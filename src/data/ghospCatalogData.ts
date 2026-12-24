import {
  MedicationItem,
  MedicationLotOption,
  WorkspaceCategoryTab,
} from '../types/label';
import { resolveAnvisaIn199TallMan } from './anvisaIn199TallMan';
import {
  resolveBrazilianCommercialNames,
  stripCommercialNamesFromDcb,
} from './brazilianCommercialNames';
import { resolveMaxDailyDose } from './brazilianMaxDailyDose';
import {
  CompactLotTuple,
  CompactStockItemTuple,
  GHOSP_ANTIMICROBIANOS,
  GHOSP_MEDICAMENTOS_INSUMOS,
  GHOSP_PSICOTROPICOS,
} from './ghospStockMeds';
import { GHOSP_MATERIAIS_HOSPITALARES } from './ghospStockMaterials';

type GhospGroup =
  | 'ANTIMICROBIANOS'
  | 'MATERIAIS_HOSPITALARES'
  | 'MEDICAMENTOS_E_INSUMOS'
  | 'PSICOTROPICOS';

function parseBrDateToIso(brDate: string): string {
  const m = (brDate || '').trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return '';
  const [, dd, mm, yyyy] = m;
  const yearNum = parseInt(yyyy, 10);
  // Corrige eventuais anos absurdos de digitação no G-HOSP (ex: 3099 / 9099 -> 2099)
  const safeYear = yearNum > 2099 ? '2099' : yyyy;
  return `${safeYear}-${mm}-${dd}`;
}

function parseLots(tuples: CompactLotTuple[]): MedicationLotOption[] {
  const seen = new Set<string>();
  const lots: MedicationLotOption[] = [];
  for (const [rawBatch, brDate, rawMfr] of tuples) {
    const batch = (rawBatch || '').trim();
    const expirationDate = parseBrDateToIso(brDate);
    const manufacturer = (rawMfr || '').trim();
    if (!batch) continue;
    const key = `${batch.toLowerCase()}|${expirationDate}|${manufacturer.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    lots.push({ batch, expirationDate, manufacturer });
  }
  return lots;
}

function toTitleCasePt(str: string): string {
  const lowerWords = new Set([
    'de',
    'da',
    'do',
    'das',
    'dos',
    'em',
    'e',
    'a',
    'o',
    'para',
    'com',
    'sem',
    'por',
    'ou',
    'ao',
    'à',
    'no',
    'na',
    'nos',
    'nas',
  ]);
  const keepUpper = new Set([
    'NPH',
    'TNT',
    'EVA',
    'PVC',
    'CPAP',
    'HMEF',
    'PEEP',
    'LED',
    'BOPP',
    'RHU',
    'EPO',
    'AR',
    'G',
    'GG',
    'EG',
    'M',
    'P',
    'PP',
    'XG',
    'SV',
    'B1',
    'B2',
    'B3',
    'B5',
    'B6',
    'B12',
    'K1',
    'ANTI-D',
    'U-TAPE',
    'CT300',
    'YK009',
    'VF1000LED',
    'HS-ABBN',
    '220V',
  ]);

  return str
    .split(/\s+/)
    .map((word, index) => {
      if (!word) return word;
      const cleanUpper = word.replace(/[(),]/g, '').toUpperCase();
      if (keepUpper.has(cleanUpper)) {
        return word.toUpperCase();
      }
      // Preserva unidades / calibres / medidas como 10ML, 25MG, 14FR, 22G, 500MG/5ML, 10CM
      if (/^\d/.test(word)) {
        return word
          .replace(/MG/gi, 'mg')
          .replace(/MCG/gi, 'mcg')
          .replace(/ML/gi, 'mL')
          .replace(/UI/gi, 'UI')
          .replace(/CM/gi, 'cm')
          .replace(/MM/gi, 'mm')
          .replace(/FR/gi, 'Fr')
          .replace(/GR/gi, 'g')
          .replace(/G(?=$|\s|\/|\))/gi, 'g')
          .replace(/L(?=$|\s|\/|\))/gi, 'L')
          .replace(/X/g, ' × ');
      }
      const lower = word.toLowerCase();
      if (index > 0 && (lowerWords.has(lower) || lower === 'boulardii')) {
        return lower;
      }
      if (lower.startsWith("d'") && lower.length > 2) {
        return "d'" + lower.charAt(2).toUpperCase() + lower.slice(3);
      }
      if (lower.startsWith('(') && lower.length > 1) {
        return '(' + lower.charAt(1).toUpperCase() + lower.slice(2);
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function isMaterialInsideMedsGroup(rawUpper: string): boolean {
  const norm = rawUpper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  return (
    norm.startsWith('CURATIVO ') ||
    norm.startsWith('GAZE DE RAYON') ||
    norm.startsWith('GEL CONDUTOR') ||
    norm.startsWith('DISPOSITIVO INTRAUTERINO') ||
    norm.startsWith('DESINFETANTE ') ||
    norm.startsWith('FORMALDEIDO') ||
    norm.startsWith('ALCOOL ') ||
    norm.startsWith('AGUA OXIGENADA') ||
    norm.startsWith('VASELINA ') ||
    norm.startsWith('HIDROGEL AMORFO') ||
    norm.startsWith('GLICERINA LIQUIDA') ||
    norm.startsWith('ETER SULFURICO')
  );
}

function isHighAlertMedication(rawUpper: string, cleanDcbLower: string): boolean {
  // Colchicina explicitamente NÃO é MAV
  if (cleanDcbLower.includes('colchicina')) return false;

  const isInjectable =
    rawUpper.includes('INJETÁVEL') ||
    rawUpper.includes('INJETAVEL') ||
    rawUpper.includes('AMPOLA') ||
    rawUpper.includes('SERINGA') ||
    rawUpper.includes('FRASCO AMPOLA') ||
    rawUpper.includes('SOLUÇÃO PARA INFUSÃO') ||
    rawUpper.includes('INFUSÃO');

  if (cleanDcbLower.includes('insulina')) return true;
  if (
    cleanDcbLower.includes('heparina') ||
    cleanDcbLower.includes('enoxaparina') ||
    cleanDcbLower.includes('rivaroxabana')
  )
    return true;
  if (cleanDcbLower.includes('alteplase')) return true;
  if (cleanDcbLower.includes('adenosina')) return true;
  if (cleanDcbLower.includes('amiodarona')) return true;
  if (cleanDcbLower.includes('digoxina') || cleanDcbLower.includes('deslanos'))
    return true;
  if (
    cleanDcbLower.includes('epinefrina') ||
    cleanDcbLower.includes('norepinefrina') ||
    cleanDcbLower.includes('dopamina') ||
    cleanDcbLower.includes('dobutamina') ||
    cleanDcbLower.includes('vasopressina') ||
    cleanDcbLower.includes('efedrina') ||
    cleanDcbLower.includes('etilefrina')
  ) {
    return true;
  }
  if (
    cleanDcbLower.includes('nitroglicerina') ||
    cleanDcbLower.includes('nitroprussiato')
  ) {
    return true;
  }
  if (
    cleanDcbLower.includes('bupivacaina') ||
    cleanDcbLower.includes('ropivacaina') ||
    (cleanDcbLower.includes('lidocaina') && isInjectable)
  ) {
    return true;
  }
  if (
    cleanDcbLower.includes('rocuronio') ||
    cleanDcbLower.includes('cisatracurio') ||
    cleanDcbLower.includes('suxametonio') ||
    cleanDcbLower.includes('dantroleno')
  ) {
    return true;
  }
  if (
    cleanDcbLower.includes('propofol') ||
    cleanDcbLower.includes('etomidato') ||
    cleanDcbLower.includes('sevoflurano') ||
    cleanDcbLower.includes('escetamina') ||
    cleanDcbLower.includes('dexmedetomidina')
  ) {
    return true;
  }
  if (
    cleanDcbLower.includes('fentanila') ||
    cleanDcbLower.includes('morfina') ||
    (cleanDcbLower.includes('midazolam') && isInjectable) ||
    cleanDcbLower.includes('tramadol')
  ) {
    return true;
  }
  if (cleanDcbLower.includes('ocitocina') || cleanDcbLower.includes('misoprostol')) {
    return true;
  }
  if (
    cleanDcbLower.includes('glicose 50%') ||
    rawUpper.includes('GLICOSE 50%') ||
    cleanDcbLower.includes('glicose 25%') ||
    rawUpper.includes('GLICOSE 25%')
  ) {
    return true;
  }
  const normUpper = rawUpper.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (
    normUpper.includes('CLORETO DE SODIO 20%') ||
    normUpper.includes('POTASSIO CLOR. 10%') ||
    normUpper.includes('POTASSIO CLOR. 19,1%') ||
    normUpper.includes('MAGNESIO SULF. 50%') ||
    normUpper.includes('MAGNESIO SULF. 10%') ||
    normUpper.includes('GLICONATO DE CALCIO 10%') ||
    normUpper.includes('BICARBONATO DE SODIO 8,4%')
  ) {
    return true;
  }
  if (
    cleanDcbLower.includes('anfotericina b') ||
    cleanDcbLower.includes('vancomicina') ||
    cleanDcbLower.includes('nirmatrelvir') ||
    cleanDcbLower.includes('fitomenadiona') ||
    cleanDcbLower.includes('hidroxido ferrico') ||
    cleanDcbLower.includes('oxido ferrico') ||
    cleanDcbLower.includes('aminofilina') ||
    (cleanDcbLower.includes('furosemida') && isInjectable) ||
    (cleanDcbLower.includes('clonidina') && isInjectable) ||
    (cleanDcbLower.includes('prometazina') && isInjectable)
  ) {
    return true;
  }
  return false;
}

function inferPharmaceuticalForm(rawUpper: string, unit: string, isMaterial: boolean): string {
  if (isMaterial) {
    if (unit === 'CX') return 'Caixa';
    if (unit === 'PC') return 'Pacote';
    if (unit === 'PAR') return 'Par Estéril';
    if (unit === 'RL') return 'Rolo';
    if (unit === 'FR') return 'Frasco';
    if (unit === 'TB') return 'Tubo / Bisnaga';
    if (unit === 'SER') return 'Seringa Descartável';
    if (unit === 'KG') return 'Quilograma';
    return 'Unidade Hospitalar';
  }
  if (rawUpper.includes('COMPRIMIDO SUBLINGUAL')) return 'Comprimido Sublingual';
  if (rawUpper.includes('COMPRIMIDO MASTIGÁVEL')) return 'Comprimido Mastigável';
  if (rawUpper.includes('COMPRIMIDO REVESTIDO')) return 'Comprimido Revestido';
  if (rawUpper.includes('COMPRIMIDO VAGINAL')) return 'Comprimido Vaginal';
  if (rawUpper.includes('COMPRIMIDO')) return 'Comprimido';
  if (rawUpper.includes('CÁPSULAS INALATÓRIAS') || rawUpper.includes('CAPSULAS INALATÓRIAS'))
    return 'Cápsula com Pó para Inalação';
  if (rawUpper.includes('CÁPSULA DURA') || rawUpper.includes('CAPSULA DURA'))
    return 'Cápsula Dura';
  if (rawUpper.includes('CÁPSULA') || rawUpper.includes('CAPSULA') || unit === 'CAP')
    return 'Cápsula';
  if (rawUpper.includes('PÓ PARA SUSPENSÃO ORAL')) return 'Pó para Suspensão Oral';
  if (rawUpper.includes('PÓ GRANULADO')) return 'Pó Granulado para Solução Oral';
  if (rawUpper.includes('PÓ PARA SOLUÇÃO ORAL') || unit === 'SACHE')
    return 'Pó para Solução Oral (Sachê)';
  if (rawUpper.includes('ENVELOPE') || unit === 'ENV') return 'Pó em Envelope';
  if (rawUpper.includes('AMBROXOL') && rawUpper.includes('XAROPE')) {
    if (
      rawUpper.includes('INFANTIL') ||
      rawUpper.includes('PEDIÁTRIC') ||
      rawUpper.includes('PEDIATRIC')
    )
      return 'Xarope Pediátrico';
    if (rawUpper.includes('ADULTO')) return 'Xarope Adulto';
  }
  if (rawUpper.includes('XAROPE')) return 'Xarope / Solução Oral';
  if (rawUpper.includes('SUSPENSÃO ORAL') || rawUpper.includes('SUSPENSAO ORAL'))
    return 'Suspensão Oral';
  if (rawUpper.includes('SOLUÇÃO ORAL (GOTAS)')) return 'Solução Oral em Gotas';
  if (
    rawUpper.includes('SOLUÇÃO ORAL PEDIÁTRICA') ||
    rawUpper.includes('SOLUÇÃO ORAL PEDIATRICA')
  )
    return 'Solução Oral Pediátrica';
  if (rawUpper.includes('SOLUÇÃO ORAL ADULTO')) return 'Solução Oral Adulto';
  if (rawUpper.includes('SOLUÇÃO ORAL')) return 'Solução Oral';
  if (rawUpper.includes('SOLUÇÃO OFTÁLMICA')) return 'Solução Oftálmica (Colírio)';
  if (rawUpper.includes('SOLUÇÃO OTOLÓGICA')) return 'Solução Otológica';
  if (rawUpper.includes('SOLUÇÃO AEROSSOL') || rawUpper.includes('SUSPENSÃO AEROSSOL'))
    return 'Suspensão Aerossol Inalatória';
  if (rawUpper.includes('SOLUÇÃO INJETÁVEL') && rawUpper.includes('NEBULIZAÇÃO'))
    return 'Solução Injetável / Nebulização (Ampola)';
  if (rawUpper.includes('SOLUÇÃO INALATÓRIA') || rawUpper.includes('NEBULIZAÇÃO'))
    return 'Solução para Nebulização';
  if (rawUpper.includes('SOLUÇÃO INALANTE')) return 'Líquido Volátil para Inalação';
  if (rawUpper.includes('SPRAY')) return 'Solução Tópica em Spray';
  if (rawUpper.includes('CREME VAGINAL')) return 'Creme Vaginal (Bisnaga)';
  if (rawUpper.includes('GEL VAGINAL')) return 'Gel Vaginal (Bisnaga)';
  if (rawUpper.includes('CREME')) return 'Creme Dermatológico';
  if (rawUpper.includes('POMADA')) return 'Pomada Tópica';
  if (rawUpper.includes('PASTA')) return 'Pasta Dermatológica Tópica';
  if (rawUpper.includes('GELEIA') || rawUpper.includes('GEL')) return 'Gel Tópico';
  if (rawUpper.includes('LOÇÃO')) return 'Loção Cremosa Tópica';
  if (rawUpper.includes('SOLUÇÃO TÓPICA') || rawUpper.includes('SOLUCAO TOPICA'))
    return 'Solução Tópica';
  if (rawUpper.includes('CLOREXIDINA') && !rawUpper.includes('ENXAGUANTE BUCAL'))
    return 'Solução Antisséptica Tópica';
  if (rawUpper.includes('ÓLEO CICATRIZANTE') || rawUpper.includes('OLEO CICATRIZANTE'))
    return 'Óleo Cicatrizante Tópico';
  if (rawUpper.includes('ÓLEO MINERAL') || rawUpper.includes('OLEO MINERAL'))
    return 'Solução Oral / Tópica (Óleo Mineral)';
  if (rawUpper.includes('SOLUÇÃO RETAL') || rawUpper.includes('LAXANTE RETAL') || rawUpper.includes('ENEMA'))
    return 'Solução Retal';
  if (rawUpper.includes('ALFAPORACTANTO'))
    return 'Suspensão Endotraqueal (Frasco-Ampola)';
  if (rawUpper.includes('ÁGUA DESTILADA') || rawUpper.includes('AGUA DESTILADA'))
    return unit === 'FLAC'
      ? 'Solução Injetável (Flaconete)'
      : 'Água para Injetáveis / Irrigação (Frasco)';
  if (rawUpper.includes('CANETA')) return 'Caneta Preenchida Injetável';
  if (rawUpper.includes('REFIL')) return 'Refil Injetável';
  if (rawUpper.includes('SERINGA PREENCHIDA') || unit === 'SER')
    return 'Seringa Preenchida Injetável';
  if (rawUpper.includes('PÓ LIOFILIZADO') || rawUpper.includes('PÓ PARA SOLUÇÃO INJETÁVEL'))
    return 'Pó para Solução Injetável (Frasco-Ampola)';
  if (
    rawUpper.includes('SOLUÇÃO INJETÁVEL') &&
    rawUpper.includes('SISTEMA FECHADO')
  )
    return 'Solução Injetável (Sistema Fechado)';
  if (
    rawUpper.includes('SISTEMA FECHADO') ||
    rawUpper.includes('BOLSA/FRASCO') ||
    rawUpper.includes('BOLSA ')
  )
    return 'Solução para Infusão (Sistema Fechado)';
  if (rawUpper.includes('SOLUÇÃO PARA INFUSÃO'))
    return 'Solução para Infusão Endovenosa';
  if (rawUpper.includes('SOLUÇÃO INJETÁVEL') || unit === 'AMP')
    return 'Solução Injetável (Ampola)';
  if (rawUpper.includes('FRASCO AMPOLA') || unit === 'FA')
    return 'Solução Injetável (Frasco-Ampola)';
  if (rawUpper.includes('FÓRMULA') || rawUpper.includes('FORMULA') || unit === 'LT')
    return 'Pó para Preparo de Fórmula Infantil (Lata)';
  if (unit === 'FLAC') return 'Solução Injetável (Flaconete)';
  return 'Apresentação Hospitalar';
}

function inferRoute(rawUpper: string, form: string, isMaterial: boolean): string {
  if (isMaterial) {
    if (rawUpper.includes('ENDOTRAQUEAL') || rawUpper.includes('TRAQUEOSTOMIA') || rawUpper.includes('OXIGÊNIO') || rawUpper.includes('NEBULIZAÇÃO') || rawUpper.includes('CPAP') || rawUpper.includes('VENTURI'))
      return 'Uso Respiratório / Via Aérea';
    if (rawUpper.includes('INTRAVENOSO') || rawUpper.includes('EQUIPO') || rawUpper.includes('SCALP') || rawUpper.includes('SUBCLÁVIA') || rawUpper.includes('SERINGA') || rawUpper.includes('AGULHA'))
      return 'Uso Endovenoso / Parenteral';
    if (rawUpper.includes('FOLEY') || rawUpper.includes('URETRAL') || rawUpper.includes('URINA'))
      return 'Uso Urológico';
    if (rawUpper.includes('ENTERAL') || rawUpper.includes('NASOGÁSTRICA') || rawUpper.includes('GASTROSTOMIA'))
      return 'Uso Enteral / Gástrico';
    if (rawUpper.includes('CURATIVO') || rawUpper.includes('GAZE') || rawUpper.includes('ATADURA') || rawUpper.includes('ESPARADRAPO') || rawUpper.includes('FITA ADESIVA'))
      return 'Uso Tópico / Curativo';
    return 'Uso Hospitalar';
  }
  if (rawUpper.includes('SUBLINGUAL')) return 'Uso Sublingual';
  if (rawUpper.includes('ORAL OU VAGINAL')) return 'Uso Oral ou Vaginal';
  if (rawUpper.includes('VAGINAL')) return 'Uso Vaginal';
  if (rawUpper.includes('OFTÁLMIC')) return 'Uso Oftálmico';
  if (rawUpper.includes('OTOLÓGIC')) return 'Uso Otológico';
  if (rawUpper.includes('RETAL') || rawUpper.includes('ENEMA')) return 'Uso Retal';
  if (rawUpper.includes('SOLUÇÃO INJETÁVEL') && rawUpper.includes('NEBULIZAÇÃO'))
    return 'Uso Endovenoso / Intramuscular / Inalatório';
  if (rawUpper.includes('ALFAPORACTANTO')) return 'Uso Endotraqueal';
  if (rawUpper.includes('ÁGUA DESTILADA') || rawUpper.includes('AGUA DESTILADA'))
    return 'Uso Parenteral / Diluente';
  if (rawUpper.includes('AEROSSOL') || rawUpper.includes('INALATÓR') || rawUpper.includes('NEBULIZAÇÃO') || rawUpper.includes('INALANTE'))
    return 'Uso Inalatório';
  if (rawUpper.includes('ENXAGUANTE BUCAL')) return 'Uso Bucal';
  if (
    (rawUpper.includes('CLOREXIDINA') && !rawUpper.includes('ENXAGUANTE BUCAL')) ||
    rawUpper.includes('PERMANGANATO')
  ) {
    return 'Uso Tópico';
  }
  if (
    rawUpper.includes('CREME') ||
    rawUpper.includes('POMADA') ||
    rawUpper.includes('PASTA') ||
    rawUpper.includes('GEL ') ||
    rawUpper.includes('GELEIA') ||
    rawUpper.includes('LOÇÃO') ||
    rawUpper.includes('SPRAY') ||
    rawUpper.includes('TÓPIC')
  ) {
    return 'Uso Tópico';
  }
  if (rawUpper.includes('INJETÁVEL IM')) return 'Uso Intramuscular';
  if (
    rawUpper.includes('INJETÁVEL EV') ||
    rawUpper.includes('INTRAVENOS') ||
    rawUpper.includes('INFUSÃO') ||
    rawUpper.includes('SISTEMA FECHADO') ||
    rawUpper.includes('BOLSA')
  )
    return 'Uso Endovenoso';
  if (
    rawUpper.includes('INSULINA') ||
    rawUpper.includes('ENOXAPARINA') ||
    rawUpper.includes('SUBCUTÂNE') ||
    rawUpper.includes('SUBCUTANE')
  )
    return 'Uso Subcutâneo';
  if (form.includes('Injetável') || form.includes('Ampola') || form.includes('Frasco-Ampola'))
    return 'Uso Endovenoso / Intramuscular';
  return 'Uso Oral';
}

function inferTargetAudience(rawUpper: string): string {
  if (rawUpper.includes('TRAMADOL')) return 'Uso Adulto';
  if (rawUpper.includes('NEONATAL') && rawUpper.includes('PEDIÁTRIC'))
    return 'Uso Neonatal e Pediátrico';
  if (rawUpper.includes('NEONATAL')) return 'Uso Neonatal';
  if (
    rawUpper.includes('INFANTIL') ||
    rawUpper.includes('PEDIÁTRIC') ||
    rawUpper.includes('PEDIATRIC') ||
    rawUpper.includes('0 A 6 MESES') ||
    rawUpper.includes('0-12 MESES')
  ) {
    if (rawUpper.includes('ADULTO')) return 'Uso Adulto e Pediátrico';
    return 'Uso Pediátrico';
  }
  if (rawUpper.includes('ADULTO') && !rawUpper.includes('PEDIÁTRIC') && !rawUpper.includes('INFANTIL'))
    return 'Uso Adulto';
  if (rawUpper.includes('GERIÁTRICA')) return 'Uso Adulto e Geriátrico';
  return 'Uso Adulto e Pediátrico';
}

function inferTherapeuticClass(
  group: GhospGroup,
  cleanDcbLower: string,
  isMaterial: boolean,
  rawNormalizedLower?: string
): string {
  if (isMaterial) {
    const text = `${cleanDcbLower} ${rawNormalizedLower || ''}`;

    // EPI (diferencia máscara cirúrgica/respirador de máscaras de oxigênio/nebulização,
    // e evita classificar cateter nasal tipo óculos ou pronga com touca como EPI)
    if (
      text.includes('luva') ||
      text.includes('avental') ||
      (text.includes('touca') && !text.includes('pronga') && !text.includes('cpap')) ||
      text.includes('prope') ||
      (text.includes('oculos') && !text.includes('cateter nasal')) ||
      text.includes('protetor facial') ||
      text.includes('face shield') ||
      text.includes('capote') ||
      text.includes('mascara cirurgica') ||
      text.includes('mascara descartavel') ||
      text.includes('mascara tripla') ||
      text.includes('mascara n95') ||
      text.includes('mascara pff') ||
      text.includes('respirador')
    ) {
      return 'EPI';
    }

    // Nutrição Enteral (antes de Infusão e Sondagem para capturar equipo/sonda enteral e gastrostomia)
    if (
      text.includes('dieta enteral') ||
      text.includes('alimentacao enteral') ||
      text.includes('nutricao enteral') ||
      text.includes('gastrostomia') ||
      text.includes('sonda enteral') ||
      text.includes('equipo enteral') ||
      text.includes('frasco de alimentacao') ||
      text.includes('adaptador para dieta')
    ) {
      return 'Nutrição Enteral';
    }

    // Via Aérea e Oxigenoterapia (antes de Punção e Acesso para capturar cateter nasal e máscaras de O2)
    if (
      text.includes('tubo endotraqueal') ||
      text.includes('canula') ||
      text.includes('cateter nasal') ||
      text.includes('cateter de oxigenio') ||
      text.includes('oxigenio') ||
      text.includes('oxigenoterapia') ||
      text.includes('mascara') ||
      text.includes('reanimador') ||
      text.includes('ambu') ||
      text.includes('cpap') ||
      text.includes('bipap') ||
      text.includes('pronga') ||
      text.includes('bolsa para anestesia') ||
      text.includes('laringoscopio') ||
      text.includes('filtro barreira') ||
      text.includes('filtro hme') ||
      text.includes('espacador') ||
      text.includes('conector de cotovelo') ||
      text.includes('conector reto') ||
      text.includes('fluxometro') ||
      text.includes('tomada dupla') ||
      text.includes('valvula para rede') ||
      text.includes('valvula peep') ||
      text.includes('umidificador') ||
      text.includes('vacuometro') ||
      text.includes('traqueia') ||
      text.includes('tubo corrugado') ||
      text.includes('tubo hospitalar de silicone') ||
      text.includes('frasco coletor de vias aereas') ||
      text.includes('nebulizacao') ||
      text.includes('inalacao') ||
      text.includes('cadarco sarjado') ||
      text.includes('fixador de tubo') ||
      text.includes('intubacao')
    ) {
      return 'Via Aérea e Oxigenoterapia';
    }

    // Punção e Acesso
    if (
      text.includes('seringa') ||
      (text.includes('agulha') && !text.includes('fio ') && !text.includes('sutura')) ||
      text.includes('scalp') ||
      text.includes('cateter') ||
      text.includes('abocath') ||
      text.includes('jelco') ||
      text.includes('lanceta') ||
      text.includes('garrote') ||
      text.includes('dispositivos intravenosos') ||
      text.includes('acesso venoso') ||
      text.includes('localizador de veias') ||
      text.includes('tampa luer') ||
      text.includes('polifix') ||
      text.includes('extensor')
    ) {
      return 'Punção e Acesso';
    }

    // Infusão
    if (
      text.includes('equipo') ||
      text.includes('infusor') ||
      text.includes('torneira') ||
      text.includes('bolsa pressorica') ||
      text.includes('bureta')
    ) {
      return 'Infusão';
    }

    // Sondagem
    if (text.includes('sonda')) {
      return 'Sondagem';
    }

    // Material Cirúrgico
    if (
      text.includes('fio ') ||
      text.includes('sutura') ||
      text.includes('bisturi') ||
      text.includes('tela de polipropileno') ||
      text.includes('clips de titanio') ||
      text.includes('videolaparoscopia') ||
      text.includes('campo operatorio') ||
      text.includes('campo cirurgico') ||
      text.includes('pinca') ||
      text.includes('clamp umbilical') ||
      text.includes('grampeador') ||
      text.includes('trocater') ||
      text.includes('eletrocauterio') ||
      text.includes('placa neutra')
    ) {
      return 'Material Cirúrgico';
    }

    // Drenagem
    if (
      text.includes('dreno') ||
      text.includes('drenagem') ||
      text.includes('frasco coletor de secrecao')
    ) {
      return 'Drenagem';
    }

    // Esterilização / CME
    if (
      text.includes('bobina') ||
      text.includes('indicador biologico') ||
      text.includes('indicador quimico') ||
      text.includes('integrador') ||
      text.includes('bowie-dick') ||
      text.includes('embalagem tubular') ||
      text.includes('autoclave') ||
      text.includes('esterilizacao') ||
      text.includes('grau cirurgico')
    ) {
      return 'Esterilização / CME';
    }

    // Curativos e Imobilização
    if (
      text.includes('curativo') ||
      text.includes('gaze') ||
      text.includes('atadura') ||
      text.includes('algodao') ||
      text.includes('esparadrapo') ||
      text.includes('fita adesiva') ||
      text.includes('fita microporosa') ||
      text.includes('micropore') ||
      text.includes('malha tubular') ||
      text.includes('tala ') ||
      text.includes('colar cervical') ||
      text.includes('hidrogel') ||
      text.includes('oleo cicatrizante') ||
      text.includes('alginato') ||
      text.includes('hidrocoloide') ||
      text.includes('filme transparente') ||
      text.includes('compressa') ||
      text.includes('tipoia') ||
      text.includes('imobilizador')
    ) {
      return 'Curativos e Imobilização';
    }

    // Antissépticos e Saneantes
    if (
      text.includes('agua oxigenada') ||
      text.includes('alcool') ||
      text.includes('desinfetante') ||
      text.includes('detergente') ||
      text.includes('formaldeido') ||
      text.includes('gel antisseptico') ||
      text.includes('eter sulfurico') ||
      text.includes('glicerina') ||
      text.includes('vaselina') ||
      text.includes('almotolia') ||
      text.includes('clorexidina') ||
      text.includes('hipoclorito') ||
      text.includes('sabonete') ||
      text.includes('antisseptico')
    ) {
      return 'Antissépticos e Saneantes';
    }

    // Diagnóstico e Monitorização
    if (
      text.includes('esfigmomanometro') ||
      text.includes('estetoscopio') ||
      text.includes('oximetro') ||
      text.includes('termometro') ||
      text.includes('otoscopio') ||
      text.includes('doppler') ||
      text.includes('glicometro') ||
      text.includes('medir glicose') ||
      text.includes('glicemia') ||
      text.includes('eletrodo') ||
      text.includes('gel condutor') ||
      text.includes('abaixador lingual') ||
      text.includes('espatula de ayres') ||
      text.includes('especulo') ||
      text.includes('manguito') ||
      text.includes('tira reagente') ||
      text.includes('teste rapido') ||
      text.includes('swab') ||
      text.includes('tubo de coleta')
    ) {
      return 'Diagnóstico e Monitorização';
    }

    // Descarte e Coleta
    if (
      text.includes('perfurocortantes') ||
      text.includes('coletor de urina') ||
      text.includes('bolsa coletora') ||
      text.includes('colostomia') ||
      text.includes('urostomia') ||
      text.includes('ileostomia') ||
      text.includes('saco plastico') ||
      text.includes('saco para lixo') ||
      text.includes('cobertura para obito') ||
      text.includes('coletor universal') ||
      text.includes('frasco coletor')
    ) {
      return 'Descarte e Coleta';
    }

    // Higiene e Conforto
    if (
      text.includes('fralda') ||
      text.includes('lencol') ||
      text.includes('toalha') ||
      text.includes('manta termica') ||
      text.includes('colchao') ||
      text.includes('bolsa termica') ||
      text.includes('aparelho de barbear') ||
      text.includes('escova ') ||
      text.includes('ducha oftalmica') ||
      text.includes('pulseira de identificacao') ||
      text.includes('preservativo') ||
      text.includes('dispositivo intrauterino') ||
      text.includes('absorvente')
    ) {
      return 'Higiene e Conforto';
    }

    // Fisioterapia
    if (
      text.includes('bola anti-burst') ||
      text.includes('clipe borboleta') ||
      text.includes('disco proprioceptivo') ||
      text.includes('exercitador') ||
      text.includes('halter')
    ) {
      return 'Fisioterapia';
    }

    return 'Material Hospitalar';
  }

  if (group === 'ANTIMICROBIANOS') {
    if (cleanDcbLower.includes('dolutegravir') || cleanDcbLower.includes('tenofovir'))
      return 'Antiviral / Antirretroviral (Portaria 344/98)';
    if (cleanDcbLower.includes('aciclovir') || cleanDcbLower.includes('oseltamivir') || cleanDcbLower.includes('nirmatrelvir'))
      return 'Antiviral';
    if (cleanDcbLower.includes('anfotericina') || cleanDcbLower.includes('fluconazol') || cleanDcbLower.includes('nistatina') || cleanDcbLower.includes('micafungina') || cleanDcbLower.includes('cetoconazol'))
      return 'Antifúngico';
    if (cleanDcbLower.includes('ivermectina') || cleanDcbLower.includes('nitazoxanida') || cleanDcbLower.includes('secnidazol') || cleanDcbLower.includes('permetrina'))
      return 'Antiparasitário';
    return 'Antimicrobiano / Antibiótico';
  }

  if (group === 'PSICOTROPICOS') {
    if (cleanDcbLower.includes('morfina') || cleanDcbLower.includes('fentanila') || cleanDcbLower.includes('tramadol') || cleanDcbLower.includes('codeina'))
      return 'Analgésico Opioide (Portaria 344/98)';
    if (cleanDcbLower.includes('diazepam') || cleanDcbLower.includes('clonazepam') || cleanDcbLower.includes('midazolam'))
      return 'Benzodiazepínico (Portaria 344/98)';
    if (cleanDcbLower.includes('haloperidol') || cleanDcbLower.includes('clorpromazina') || cleanDcbLower.includes('risperidona') || cleanDcbLower.includes('quetiapina'))
      return 'Antipsicótico (Portaria 344/98)';
    if (cleanDcbLower.includes('fenitoina') || cleanDcbLower.includes('fenobarbital') || cleanDcbLower.includes('levetiracetam') || cleanDcbLower.includes('valproato') || cleanDcbLower.includes('pregabalina') || cleanDcbLower.includes('carbamazepina'))
      return 'Anticonvulsivante (Portaria 344/98)';
    if (cleanDcbLower.includes('amitriptilina') || cleanDcbLower.includes('fluoxetina') || cleanDcbLower.includes('sertralina') || cleanDcbLower.includes('duloxetina') || cleanDcbLower.includes('desvenlafaxina') || cleanDcbLower.includes('trazodona'))
      return 'Antidepressivo (Portaria 344/98)';
    if (cleanDcbLower.includes('escetamina') || cleanDcbLower.includes('dexmedetomidina'))
      return 'Anestésico / Sedativo (Portaria 344/98)';
    if (cleanDcbLower.includes('dolutegravir') || cleanDcbLower.includes('tenofovir'))
      return 'Antirretroviral (Portaria 344/98)';
    if (cleanDcbLower.includes('misoprostol'))
      return 'Uterotônico (Portaria 344/98)';
    if (cleanDcbLower.includes('litio'))
      return 'Estabilizador de Humor (Portaria 344/98)';
    return 'Psicotrópico / Controlado (Portaria 344/98)';
  }

  // Medicamentos Gerais
  if (cleanDcbLower.includes('dipirona') || cleanDcbLower.includes('paracetamol') || cleanDcbLower.includes('cetorolaco'))
    return 'Analgésico e Antitérmico';
  if (cleanDcbLower.includes('ibuprofeno') || cleanDcbLower.includes('diclofenaco') || cleanDcbLower.includes('cetoprofeno') || cleanDcbLower.includes('nimesulida') || cleanDcbLower.includes('meloxicam') || cleanDcbLower.includes('tenoxicam'))
    return 'Anti-inflamatório Não Esteroidal';
  if (cleanDcbLower.includes('dexametasona') || cleanDcbLower.includes('hidrocortisona') || cleanDcbLower.includes('metilprednisolona') || cleanDcbLower.includes('prednisona') || cleanDcbLower.includes('prednisolona') || cleanDcbLower.includes('beclometasona'))
    return 'Corticosteroide';
  if (cleanDcbLower.includes('losartana') || cleanDcbLower.includes('enalapril') || cleanDcbLower.includes('captopril') || cleanDcbLower.includes('anlodipino') || cleanDcbLower.includes('atenolol') || cleanDcbLower.includes('carvedilol') || cleanDcbLower.includes('bisoprolol') || cleanDcbLower.includes('metoprolol') || cleanDcbLower.includes('propranolol') || cleanDcbLower.includes('hidralazina') || cleanDcbLower.includes('metildopa') || cleanDcbLower.includes('nifedipino') || cleanDcbLower.includes('clonidina') || cleanDcbLower.includes('sacubitril'))
    return 'Anti-hipertensivo / Cardiovascular';
  if (cleanDcbLower.includes('furosemida') || cleanDcbLower.includes('hidroclorotiazida') || cleanDcbLower.includes('espironolactona') || cleanDcbLower.includes('clortalidona') || cleanDcbLower.includes('manitol'))
    return 'Diurético';
  if (cleanDcbLower.includes('amiodarona') || cleanDcbLower.includes('adenosina') || cleanDcbLower.includes('digoxina') || cleanDcbLower.includes('deslanos'))
    return 'Antiarrítmico / Cardiotônico';
  if (cleanDcbLower.includes('epinefrina') || cleanDcbLower.includes('norepinefrina') || cleanDcbLower.includes('dopamina') || cleanDcbLower.includes('dobutamina') || cleanDcbLower.includes('vasopressina') || cleanDcbLower.includes('efedrina') || cleanDcbLower.includes('etilefrina'))
    return 'Vasopressor / Droga Vasoativa';
  if (cleanDcbLower.includes('enoxaparina') || cleanDcbLower.includes('heparina') || cleanDcbLower.includes('rivaroxabana') || cleanDcbLower.includes('clopidogrel') || cleanDcbLower.includes('acido acetilsalicilico') || cleanDcbLower.includes('alteplase'))
    return 'Anticoagulante / Antiagregante Plaquetário';
  if (cleanDcbLower.includes('ondansetrona') || cleanDcbLower.includes('metoclopramida') || cleanDcbLower.includes('bromoprida') || cleanDcbLower.includes('dimenidrinato') || cleanDcbLower.includes('domperidona'))
    return 'Antiemético / Pró-cinético';
  if (cleanDcbLower.includes('omeprazol') || cleanDcbLower.includes('cimetidina') || cleanDcbLower.includes('hidroxido de aluminio'))
    return 'Protetor Gástrico / Antiácido';
  if (cleanDcbLower.includes('insulina') || cleanDcbLower.includes('dapagliflozina'))
    return 'Antidiabético';
  if (cleanDcbLower.includes('salbutamol') || cleanDcbLower.includes('ipratropio') || cleanDcbLower.includes('formoterol') || cleanDcbLower.includes('terbutalina') || cleanDcbLower.includes('acebrofilina') || cleanDcbLower.includes('ambroxol') || cleanDcbLower.includes('bromexina') || cleanDcbLower.includes('acetilcisteina') || cleanDcbLower.includes('aminofilina') || cleanDcbLower.includes('montelucaste'))
    return 'Broncodilatador / Respiratório';
  if (cleanDcbLower.includes('loratadina') || cleanDcbLower.includes('desloratadina') || cleanDcbLower.includes('dexclorfeniramina') || cleanDcbLower.includes('prometazina'))
    return 'Anti-histamínico';
  if (cleanDcbLower.includes('bupivacaina') || cleanDcbLower.includes('lidocaina') || cleanDcbLower.includes('ropivacaina') || cleanDcbLower.includes('propofol') || cleanDcbLower.includes('etomidato') || cleanDcbLower.includes('sevoflurano'))
    return 'Anestésico';
  if (cleanDcbLower.includes('rocuronio') || cleanDcbLower.includes('cisatracurio') || cleanDcbLower.includes('suxametonio') || cleanDcbLower.includes('sugamadex') || cleanDcbLower.includes('neostigmina'))
    return 'Bloqueador Neuromuscular / Reversor';
  if (cleanDcbLower.includes('soro ') || cleanDcbLower.includes('ringer') || cleanDcbLower.includes('glicose') || cleanDcbLower.includes('potassio') || cleanDcbLower.includes('cloreto de sodio') || cleanDcbLower.includes('bicarbonato') || cleanDcbLower.includes('gliconato') || cleanDcbLower.includes('magnesio'))
    return 'Solução Parenteral / Eletrólito';
  if (cleanDcbLower.includes('bisacodil'))
    return 'Laxante';
  if (cleanDcbLower.includes('saccharomyces'))
    return 'Probiótico / Antidiarreico';
  if (cleanDcbLower.includes('colchicina') || cleanDcbLower.includes('alopurinol'))
    return 'Antigotoso / Anti-inflamatório';
  if (cleanDcbLower.includes("pasta d'agua") || cleanDcbLower.includes('pasta dagua'))
    return 'Protetor Cutâneo / Dermatológico';
  if (cleanDcbLower.includes('atorvastatina') || cleanDcbLower.includes('sinvastatina'))
    return 'Hipolipemiante (Estatina)';
  if (cleanDcbLower.includes('levotiroxina'))
    return 'Hormônio Tireoidiano';
  if (cleanDcbLower.includes('clorexidina') || cleanDcbLower.includes('agua boricada'))
    return 'Antisséptico Hospitalar';
  if (cleanDcbLower.includes('imunoglobulina'))
    return 'Imunoglobulina / Imunomodulador';
  if (cleanDcbLower.includes('fórmula nutricional') || cleanDcbLower.includes('formula nutricional') || cleanDcbLower.includes('fórmula infantil'))
    return 'Nutrição Infantil';
  return 'Medicamento Hospitalar';
}

function extractMaterialNameAndSize(cleanedFull: string): {
  dcbName: string;
  concentration: string;
} {
  let working = cleanedFull.trim();
  const extractedParts: string[] = [];

  const pushSize = (raw: string) => {
    const clean = raw
      .replace(/^[(,\s-]+|[),\s-]+$/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!clean) return;
    const norm = clean.toLowerCase();
    if (!extractedParts.some((p) => p.toLowerCase() === norm)) {
      extractedParts.push(clean);
    }
  };

  // 1) Faixas e medidas entre parênteses: "(700 A 1000G)", "(10CM X 4,5M)", "(15M)", "(ADULTO, 1000ML)"
  working = working.replace(
    /\(\s*(\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|kg|fr|litros?|metros?|m|l|g)?\s*(?:[x×]|a)\s*\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|kg|fr|litros?|metros?|m|l|g))\s*\)/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );
  working = working.replace(
    /\(\s*((?:adulto|adulta|infantil|pedi[áa]tric[oa]|neonatal)\s*,\s*\d+(?:[.,]\d+)?\s*(?:ml|l|g|kg|cm|mm))\s*\)/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );
  working = working.replace(
    /\(\s*(\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|kg|fr|litros?|metros?|m|l|g))\s*\)/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );

  // 2) Dimensões compostas com X / × ou barra (com ou sem "TAMANHO" antes)
  working = working.replace(
    /\b(?:tamanho\s+)?(\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|kg|fr|metros?|m|l|g)?\s*[x×]\s*\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|kg|fr|metros?|m|l|g)?)(?![A-Za-zÀ-ÿ0-9])/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );
  working = working.replace(
    /\b(\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|fr|m)\s*\/\s*\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|fr|m))(?![A-Za-zÀ-ÿ])/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );

  // 3) "TAMANHO ..." e "NÚMERO ..." / "Nº ..."
  working = working.replace(
    /\b((?:tamanho|n[úu]mero|n[º°]\.?)\s+(?:(?:gg\/eg|pp|xg|gg|g|m|p|m[ée]dio|pequeno|grande|\d+(?:[.,]\d+)?\s*(?:cm|mm|ml|fr|g)?)(?:\s+obeso)?))(?![A-Za-zÀ-ÿ])/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );

  // 4) Fio Nylon sem a palavra "NÚMERO": "FIO NYLON 0", "FIO NYLON AGULHADO 2"
  working = working.replace(
    /\b(FIO\s+NYLON(?:\s+AGULHADO)?)\s+(\d+(?:-\d+)?)\b/i,
    (_, prefix, num) => {
      pushSize(`Número ${num}`);
      return prefix;
    }
  );

  // 5) Medidas / volumes / calibres / comprimentos unitários (unidades longas antes das curtas)
  working = working.replace(
    /\b(\d+(?:[.,]\d+)?\s*(?:litros?|metros?|polegadas?|cm|mm|ml|kg|fr|g|m|l))(?![A-Za-zÀ-ÿ])/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );

  // 6) Qualificadores de porte/público entre parênteses: "(INFANTIL)", "(ADULTO)"
  working = working.replace(
    /\(\s*(adulto|adulta|infantil|pedi[áa]tric[oa]|neonatal|obeso)\s*\)/gi,
    (_, m) => {
      pushSize(m);
      return ' ';
    }
  );

  // 7) Caso não haja medida numérica, extrai porte/tamanho explícito (ex: Grande, Adulto, Pediátrico, Obeso)
  if (extractedParts.length === 0) {
    working = working.replace(
      /\b(m[ée]dio\s+largo|grande|m[ée]dio|pequeno|obeso|uso\s+adulto|uso\s+pedi[áa]trico|uso\s+neonatal|pedi[áa]trico\/neonatal|neonatal\/pedi[áa]trico|adulto\s+e\s+infantil|adulto\s+e\s+pedi[áa]trico|adulto|adulta|pedi[áa]tric[oa])\b/gi,
      (_, m) => {
        pushSize(m.replace(/^uso\s+/i, ''));
        return ' ';
      }
    );
  } else {
    working = working.replace(/\b(obeso)\b/gi, (_, m) => {
      pushSize(m);
      return ' ';
    });
  }

  // Limpa expressões redundantes de embalagem e uso ("de uso único", "não reutilizável",
  // "caixa com X unidades", "pacote com X unidades", "pacote", "caixa", "unidade", "galão", "rolo de", etc.)
  let cleanName = working
    .replace(/\b(?:de\s+)?uso\s+[úu]nico\b/gi, ' ')
    .replace(/\bn[ãa]o\s+reutiliz[áa]vel\b/gi, ' ')
    .replace(
      /(?:\s*-\s*|\s+)(?:caixa|pacote|envelope|sach[êe]|pote|lata|tubo|bisnaga|frasco|rolo|gal[ãa]o)\s+com\s+\d+\s*(?:unidades?|unid\.?|pares?|p[çc]s?|folhas?|tiras?|envelopes?|flaconetes?)\b/gi,
      ' '
    )
    .replace(
      /\bcom\s+\d+\s*(?:unidades?|unid\.?|pares?|p[çc]s?|folhas?|tiras?)\b/gi,
      ' '
    )
    .replace(
      /\s*-\s*(?:caixa|pacote|frasco|rolo|bisnaga|gal[ãa]o|envelope|sach[êe]|pote|lata|tubo|unidade|unidades)\b/gi,
      ' '
    )
    .replace(/^rolo\s+de\s+/i, '')
    .replace(/\b(?:gal[ãa]o|pacote|caixa|unidade|unidades)\s*$/gi, '')
    .replace(/\(\s*(?:frasco|rolo|bisnaga|gal[ãa]o|pacote|caixa)?\s*\)/gi, ' ')
    .replace(/\s*-\s*$/g, '')
    .replace(/\s+([),])/g, '$1')
    .replace(/\(\s+/g, '(')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!cleanName || cleanName.length < 3) {
    cleanName = cleanedFull;
  }

  const formatMaterialSize = (raw: string): string => {
    return toTitleCasePt(raw)
      .replace(/\bLitros\b/gi, 'Litros')
      .replace(/\bLitro\b/gi, 'Litro')
      .replace(/\bMetros\b/gi, 'm')
      .replace(/\bMetro\b/gi, 'm')
      .replace(/\s*×\s*/g, ' × ')
      .replace(/\s{2,}/g, ' ')
      .trim();
  };

  return {
    dcbName: toTitleCasePt(cleanName),
    concentration: extractedParts.map(formatMaterialSize).join(' · '),
  };
}

function extractDcbAndDose(
  rawName: string,
  isMaterial: boolean
): { dcbName: string; concentration: string } {
  const cleanedFull = stripCommercialNamesFromDcb(rawName);

  if (isMaterial) {
    return extractMaterialNameAndSize(cleanedFull);
  }

  // Separa parte antes do " - " (forma farmacêutica)
  const mainPart = cleanedFull.split(/\s+-\s+/)[0].trim();

  if (/\bFERRIPOLIMALTOSE\b/i.test(mainPart)) {
    return {
      dcbName: 'Ferripolimaltose 333mg',
      concentration: 'Equiv. a 100 mg de Ferro',
    };
  }

  if (/\bLIDOCA[IÍ]NA\b/i.test(mainPart) && /\bEPINEFRINA\b/i.test(mainPart)) {
    return {
      dcbName: 'Cloridrato de Lidocaína + Epinefrina',
      concentration: '2% + 5mcg/mL 20mL',
    };
  }

  // Extrai todas as doses/concentrações (ex: 500MG/2ML, 25MG/5ML, 100MG, 0,5%, 1.000UI/ML, 20U/ML, 1G, 1 LITRO)
  const doseRegex =
    /\b\d+(?:[.,]\d+)*\s*(?:MG|MCG|G|ML|LITROS?|L|UI|U|%|MEQ|µG)(?![A-Za-zÀ-ÿ])(?:\s*\/\s*\d*(?:[.,]\d+)*\s*(?:MG|MCG|G|ML|LITROS?|L|DOSE)(?![A-Za-zÀ-ÿ]))?(?:\s+\d+(?:[.,]\d+)*\s*(?:ML|MG|G|LITROS?|L)(?![A-Za-zÀ-ÿ])(?!\s*\/))?/gi;
  const doseMatches = mainPart.match(doseRegex) || [];

  // Formata concentração preservando combinações (ex: "1 g + 200 mg")
  const formatUnitCasing = (d: string) =>
    d
      .replace(/(\d)(mg|mcg|g|ml|ui|u|l|litros?)\b/gi, '$1 $2')
      .replace(/\bLITROS?\b/gi, 'L')
      .replace(/MG/gi, 'mg')
      .replace(/MCG/gi, 'mcg')
      .replace(/µG/gi, 'mcg')
      .replace(/ML/gi, 'mL')
      .replace(/UI/gi, 'UI')
      .replace(/DOSE/gi, 'dose')
      .replace(/\bG\b/g, 'g')
      .replace(/\bL\b/g, 'L')
      .replace(/\s*\/\s*/g, '/')
      .replace(/\s{2,}/g, ' ')
      .trim();

  const isSevoflurano = /\bSEVOFLURANO\b/i.test(mainPart);
  const concentration = isSevoflurano
    ? '100% 1 mg/mL'
    : doseMatches.length > 0
    ? doseMatches.map(formatUnitCasing).join(' + ')
    : '';

  // Remove concentrações do nome do princípio ativo para deixar apenas a DCB limpa
  let dcbOnly = mainPart
    .replace(doseRegex, ' ')
    .replace(/\b\/\s*(?:ML|MG|G|L|DOSE)\b/gi, ' ')
    .replace(/\(\s*\)/g, '')
    .replace(/\(\s*(?:20%|0,5%|0,2%|12%|PESADA|ADULTO|PEDIÁTRICO|USO ADULTO E PEDIÁTRICO|ENEMA)\s*\)/gi, '')
    .replace(/\b(AMPOLA|FRASCO AMPOLA|FRASCO|BOLSA|BISNAGA|LATA|POTE|SACHE|SACHÊ|ENVELOPE|COMPRIMIDO|CÁPSULA|CAPSULA|XAROPE|CREME|POMADA|GEL|SPRAY|SOLUÇÃO INJETÁVEL|SOLUÇÃO ORAL|PÓ PARA SOLUÇÃO INJETÁVEL)\b/gi, '')
    .replace(/\s+\+\s*$/g, '')
    .replace(/^\s*\+\s+/g, '')
    .replace(/\s*\+\s*\+\s*/g, ' + ')
    .replace(/\s*\/\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (!dcbOnly || dcbOnly.length < 3) {
    dcbOnly = mainPart;
  }

  return {
    dcbName: toTitleCasePt(dcbOnly),
    concentration: concentration || 'Dose Padrão',
  };
}

function determineTabCategory(
  rawUpper: string,
  unit: string,
  isMaterial: boolean
): WorkspaceCategoryTab {
  if (isMaterial) {
    return 'bins_materiais_azul';
  }
  const isOralOrFractionable =
    unit === 'COMP' ||
    unit === 'CAP' ||
    unit === 'SACHE' ||
    unit === 'ENV' ||
    rawUpper.includes('COMPRIMIDO') ||
    rawUpper.includes('CÁPSULA') ||
    rawUpper.includes('CAPSULA') ||
    rawUpper.includes('XAROPE') ||
    rawUpper.includes('SOLUÇÃO ORAL') ||
    rawUpper.includes('SUSPENSÃO ORAL') ||
    rawUpper.includes('SUSPENSAO ORAL') ||
    rawUpper.includes('PÓ PARA SOLUÇÃO ORAL') ||
    rawUpper.includes('PÓ GRANULADO');

  if (isOralOrFractionable) {
    return 'fracionamento';
  }
  return 'bins_medicamentos';
}

function buildCatalogFromGroup(
  items: CompactStockItemTuple[],
  group: GhospGroup,
  startIdx: number
): MedicationItem[] {
  return items.map(([code, rawName, unit, lotTuples], offset) => {
    const idx = startIdx + offset;
    const rawUpper = rawName.toUpperCase();
    const isMaterial =
      group === 'MATERIAIS_HOSPITALARES' ||
      (group === 'MEDICAMENTOS_E_INSUMOS' && isMaterialInsideMedsGroup(rawUpper));

    const itemType: 'Medicamento' | 'Material Hospitalar' = isMaterial
      ? 'Material Hospitalar'
      : 'Medicamento';

    const { dcbName, concentration } = extractDcbAndDose(rawName, isMaterial);
    const cleanDcb = stripCommercialNamesFromDcb(dcbName);
    const cleanDcbLower = cleanDcb
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const in199 = isMaterial
      ? { matched: false, tallManName: cleanDcb }
      : resolveAnvisaIn199TallMan(cleanDcb);

    const pharmaceuticalForm = inferPharmaceuticalForm(rawUpper, unit, isMaterial);
    const route = inferRoute(rawUpper, pharmaceuticalForm, isMaterial);
    const targetAudience = inferTargetAudience(rawUpper);
    const rawNormalizedLower = rawName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const therapeuticClass = inferTherapeuticClass(
      group,
      cleanDcbLower,
      isMaterial,
      rawNormalizedLower
    );
    const tabCategory = determineTabCategory(rawUpper, unit, isMaterial);

    const isAntimicrobial = group === 'ANTIMICROBIANOS';
    const isControlled = group === 'PSICOTROPICOS';
    const isHighAlert =
      !isMaterial && isHighAlertMedication(rawUpper, cleanDcbLower);
    const isThermolabile =
      rawUpper.includes('TERMOLÁBIL') ||
      rawUpper.includes('TERMOLABIL') ||
      cleanDcbLower.includes('insulina') ||
      cleanDcbLower.includes('ocitocina') ||
      cleanDcbLower.includes('rocuronio') ||
      cleanDcbLower.includes('cisatracurio') ||
      cleanDcbLower.includes('imunoglobulina') ||
      cleanDcbLower.includes('anfotericina b') ||
      cleanDcbLower.includes('alfaporactanto');
    const isPhotosensitive =
      rawUpper.includes('FOTOSSENS') ||
      cleanDcbLower.includes('nitroprussiato') ||
      cleanDcbLower.includes('amiodarona') ||
      cleanDcbLower.includes('epinefrina') ||
      cleanDcbLower.includes('norepinefrina') ||
      cleanDcbLower.includes('furosemida') ||
      cleanDcbLower.includes('fitomenadiona') ||
      cleanDcbLower.includes('nitroglicerina');

    const commercialName = resolveBrazilianCommercialNames(
      rawName,
      pharmaceuticalForm,
      itemType
    );

    const knownLots = parseLots(lotTuples);

    return {
      id: code.trim() ? `ghosp-${code.trim()}` : `ghosp-custom-${idx}`,
      tabCategory,
      itemType,
      code,
      ean: '',
      dcbName: cleanDcb,
      // Exclusivamente Tall Man Lettering conforme Anexo da IN nº 199, de 12 de dezembro de 2022
      tallManName: in199.matched ? in199.tallManName : cleanDcb,
      commercialName,
      concentration,
      therapeuticClass,
      pharmaceuticalForm,
      route,
      targetAudience,
      maxDailyDose: resolveMaxDailyDose(
        cleanDcb,
        route,
        targetAudience,
        itemType
      ),
      // Lote, Validade e Marca ficam em branco por padrão; o usuário pode autocompletar pelos lotes do estoque
      manufacturer: '',
      batch: '',
      expirationDate: '',
      fractionationDate: '',
      beyondUseDate: '',
      fractionatedBy: '',
      pharmacistName: '',
      pharmacistCrf: '',
      knownLots,
      sector: 'Farmácia Hospitalar',
      aisle: isMaterial ? 'MATERIAIS' : 'FARM-HOSP',
      shelf: `PRAT-0${(idx % 5) + 1}`,
      binPosition: `BIN-${String(idx + 1).padStart(3, '0')}`,
      stockMin: 20,
      reorderPoint: 50,
      stockMax: 200,
      abcCurve: isHighAlert ? 'A' : 'B',
      xyzCurve: isHighAlert ? 'Z' : 'Y',
      kanbanBinNumber: 1,
      storageNotes: isThermolabile
        ? 'Conservar sob refrigeração (2°C a 8°C).'
        : isPhotosensitive
        ? 'Proteger da luz até a administração.'
        : '',
      isHighAlert,
      isControlled,
      isThermolabile,
      isPhotosensitive,
      // Alerta LASA / Tall Man Lettering ativado exclusivamente para fármacos da IN nº 199/2022
      isLasa: in199.matched,
      isFallRisk: false,
      isAntimicrobial,
    };
  });
}

const rawAllItems: MedicationItem[] = [
  ...buildCatalogFromGroup(GHOSP_MEDICAMENTOS_INSUMOS, 'MEDICAMENTOS_E_INSUMOS', 0),
  ...buildCatalogFromGroup(
    GHOSP_ANTIMICROBIANOS,
    'ANTIMICROBIANOS',
    GHOSP_MEDICAMENTOS_INSUMOS.length
  ),
  ...buildCatalogFromGroup(
    GHOSP_PSICOTROPICOS,
    'PSICOTROPICOS',
    GHOSP_MEDICAMENTOS_INSUMOS.length + GHOSP_ANTIMICROBIANOS.length
  ),
  ...buildCatalogFromGroup(
    GHOSP_MATERIAIS_HOSPITALARES,
    'MATERIAIS_HOSPITALARES',
    GHOSP_MEDICAMENTOS_INSUMOS.length +
      GHOSP_ANTIMICROBIANOS.length +
      GHOSP_PSICOTROPICOS.length
  ),
];

// Garante unicidade por código G-HOSP (quando preenchido) e ordena alfabeticamente por DCB dentro de cada tipo
const seenCodes = new Set<string>();
export const GHOSP_MEDICATIONS_CATALOG: MedicationItem[] = rawAllItems
  .filter((item) => {
    const key = item.code.trim();
    if (!key) return true;
    if (seenCodes.has(key)) return false;
    seenCodes.add(key);
    return true;
  })
  .sort((a, b) => a.dcbName.localeCompare(b.dcbName, 'pt-BR'));
