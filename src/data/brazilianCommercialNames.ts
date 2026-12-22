/**
 * Dicionário de Nomes Comerciais Brasileiros (Medicamentos de Referência ANVISA e Similares)
 * Regras:
 *  - Apenas marcas comerciais brasileiras (Referência e/ou Similares consagrados).
 *  - Máximo de 3 nomes comerciais por medicamento.
 *  - Sem nomes de laboratórios ou marcas genéricas.
 */

function normalizeKey(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const TRAILING_SALT_TO_DCB_REGEX =
  /^(.+?)\s+(Succinato\s+S[óo]dico|Fosfato\s+Diss[óo]dico|Fosfato\s+S[óo]dico|Dicloridrato|Cloridrato|Cloreto|Sulfato|Bissulfato|Besilato|Maleato|Fosfato|Succinato|Citrato|Tartarato|Hemitartarato|Fumarato|Hemifumarato|Bromidrato|Butilbrometo|Brometo|Mesilato|Acetato|Dipropionato|Propionato|Valerato|Benzoato|Oxalato|Dinitrato|Mononitrato|Metilsulfato|Estearato|Palmitato|Decanoato|Lactato|Sacarato)\.?$/i;

/**
 * Converte nomes com o sal abreviado ou no final para a grafia oficial da DCB brasileira,
 * sem ponto final (ex: "anLODIPino BESIL." -> "Besilato de Anlodipino",
 * "amioDARONA CLORIDR." -> "Cloridrato de Amiodarona",
 * "POTASSIO CLOR." -> "Cloreto de Potássio",
 * "HIDROCORTISONA SUCC. SÓD." -> "Succinato Sódico de Hidrocortisona"),
 * mantendo adjetivos de sal após o substantivo (ex: "Ampicilina Sódica", "Losartana Potássica").
 */
export function formatOfficialDcbSaltOrder(rawText: string): string {
  if (!rawText) return '';

  const segments = rawText.split(/\s+\+\s+/);
  const formattedSegments = segments.map((seg) => {
    const trimmed = seg.trim().replace(/\.+$/, '').trim();
    if (!trimmed) return trimmed;

    // Casos específicos da DCB oficial ANVISA
    if (/^Cetorolaco\s+Trometamol$/i.test(trimmed)) {
      return 'Trometamol Cetorolaco';
    }
    if (/^[ÓO]xido\s+F[ée]rrico\s+Sacarato$/i.test(trimmed)) {
      return 'Sacarato de Hidróxido Férrico';
    }
    if (/^Pot[áa]ssio\s+Clavulanato$/i.test(trimmed)) {
      return 'Clavulanato de Potássio';
    }
    if (
      /^(?:Lactato\s+de\s+Soro\s+Ringer|Soro\s+Ringer\s+Lacta[dt]o|Solu[cç][aã]o\s+de\s+Ringer\s+Lacta[dt]o)$/i.test(
        trimmed
      )
    ) {
      return 'Solução de Ringer Lactado';
    }

    // Move o sal substantivo do final para a frente com "de" (ex: "Anlodipino Besilato" -> "Besilato de Anlodipino")
    const match = trimmed.match(TRAILING_SALT_TO_DCB_REGEX);
    if (match) {
      const drug = match[1].trim();
      const salt = match[2].trim();
      // Evita duplicação caso já comece com "Sal de ..."
      if (!/^(Cloridrato|Sulfato|Maleato|Besilato|Fosfato|Succinato|Citrato|Tartarato|Hemitartarato|Fumarato|Hemifumarato|Brometo|Cloreto|Dinitrato|Bissulfato|Metilsulfato|Sacarato)\s+de\s+/i.test(drug)) {
        return `${salt} de ${drug}`;
      }
    }

    return trimmed;
  });

  return formattedSegments.join(' + ');
}

/**
 * Remove nomes comerciais embutidos entre parênteses, expande abreviações sem deixar ponto final
 * e formata os sais conforme a Denominação Comum Brasileira (ex: "Besilato de Anlodipino").
 */
export function stripCommercialNamesFromDcb(rawDcb: string): string {
  if (!rawDcb) return '';

  let cleaned = rawDcb
    // Remove nomes comerciais específicos entre parênteses
    .replace(
      /\s*\(\s*(Clenil(?:\s+[A-Za-zÀ-ÿ0-9]+)*|Dramin(?:\s+B6(?:\s+DL)?)?|Alenia|Atrovent|Prolopa(?:\s+(?:HBS|BD))?|Narcan|Tridil|Nipride|Noripurum(?:\s+EV)?|Fenergan|Sustrate|Entresto\s*\d*\s*mg|Minilax|Surfic|AAS|KCl|DIU|Benzetacil|Otociriax|Bactrim|Buscopan(?:\s+(?:Composto|Simples))?|Imosec|Slow\s*K|Gardenal|Paco|Tramal|Torgena|Fleet\s+Enema|Carbogel|Neutralins(?:\s+\d+L)?|Descarpack|Vicryl|Dupaco|Ambu)\s*\)/gi,
      ''
    )
    // Remove prefixos comerciais antes de parênteses com o princípio ativo
    .replace(/^DRAMIN(?:\s+EV)?\s*\((.+)\)$/i, '$1')
    .replace(/^NEVRIX\s*\((.+)\)$/i, '$1')
    // Remove avisos entre colchetes do G-HOSP
    .replace(/\s*\[[^\]]*\]/g, '')
    // Expande abreviações comuns (consumindo o ponto final com lookahead)
    .replace(/\bc\/\s*/gi, 'com ')
    .replace(/\bp\/\s*/gi, 'para ')
    .replace(/\bS\/\s*VASO(?:CONSTRITOR)?(?=\s|$|[),/+;-])/gi, 'Sem Vasoconstritor')
    .replace(/\bC\/\s*VASO(?:CONSTRITOR)?(?=\s|$|[),/+;-])/gi, 'Com Vasoconstritor')
    .replace(/\bSUCC\.?\s+S[ÓO]D\.?(?=\s|$|[),/+;-])/gi, 'Succinato Sódico')
    .replace(/\bFOSF\.?\s+S[ÓO]D\.?(?=\s|$|[),/+;-])/gi, 'Fosfato Sódico')
    .replace(/\bPOT[ÁA]SSIO\s+CLAV\.?(?=\s|$|[),/+;-])/gi, 'Clavulanato de Potássio')
    .replace(/\bDOBUTAMINA\s+CLOR\.?(?=\s|$|[),/+;-])/gi, 'Dobutamina Cloridrato')
    .replace(/\b(DICLOFENACO|OMEPRAZOL|TAZOBACTAM|DANTROLENO|DOLUTEGRAVIR|FENOBARBITAL|SUGAMADEX|SULBACTAM)\s+S[ÓO]D\.?(?=\s|$|[),/+;-])/gi, '$1 Sódico')
    .replace(/\bCLORIDR\.?(?=\s|$|[),/+;-])/gi, 'Cloridrato')
    .replace(/\bCLOR\.?(?=\s|$|[),/+;-])/gi, 'Cloreto')
    .replace(/\bSULF\.?(?=\s|$|[),/+;-])/gi, 'Sulfato')
    .replace(/\bBESIL\.?(?=\s|$|[),/+;-])/gi, 'Besilato')
    .replace(/\bBISSULF\.?(?=\s|$|[),/+;-])/gi, 'Bissulfato')
    .replace(/\bC[ÁA]LC\.?(?=\s|$|[),/+;-])/gi, 'Cálcica')
    .replace(/\bHEMIFUMAR\.?(?=\s|$|[),/+;-])/gi, 'Hemifumarato')
    .replace(/\bFUMAR\.?(?=\s|$|[),/+;-])/gi, 'Fumarato')
    .replace(/\bHEMITART\.?(?=\s|$|[),/+;-])/gi, 'Hemitartarato')
    .replace(/\bTART\.?(?=\s|$|[),/+;-])/gi, 'Tartarato')
    .replace(/\bSUCC\.?(?=\s|$|[),/+;-])/gi, 'Succinato')
    .replace(/\bFOSF\.?(?=\s|$|[),/+;-])/gi, 'Fosfato')
    .replace(/\bCITR\.?(?=\s|$|[),/+;-])/gi, 'Citrato')
    .replace(/\bBROM\.?(?=\s|$|[),/+;-])/gi, 'Brometo')
    .replace(/\bDINITR\.?(?=\s|$|[),/+;-])/gi, 'Dinitrato')
    .replace(/\bBENZAT\.?(?=\s|$|[),/+;-])/gi, 'Benzatina')
    .replace(/\bCLAV\.?(?=\s|$|[),/+;-])/gi, 'Clavulanato')
    .replace(/\bMAL\.?(?=\s|$|[),/+;-])/gi, 'Maleato')
    .replace(/\bMETILSULF\.?(?=\s|$|[),/+;-])/gi, 'Metilsulfato')
    .replace(/\bS[ÓO]D\.?(?=\s|$|[),/+;-])/gi, 'Sódica')
    .replace(/\bPOT\.?(?=\s|$|[),/+;-])/gi, 'Potássica')
    .replace(/\bSAC\.?(?=\s|$|[),/+;-])/gi, 'Sacarato')
    // Remove pontos finais residuais após palavras (preservando decimais/milhares numéricos como 1.000)
    .replace(/([A-Za-zÀ-ÿ])\.+(?=\s|$|[),/+;-])/g, '$1')
    // Remove resíduo "Itro" (artefato de "1 Litro" fatiado anteriormente)
    .replace(/\bItro\b/gi, '')
    // Remove expressões redundantes de uso e embalagem ("de uso único", "não reutilizável", "caixa com X unidades", "pacote", etc.)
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
    .replace(/\s*-\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  cleaned = cleaned
    .replace(
      /^Dimenidrinato \+ B6 \+ Glicose \+ Frutose$/i,
      'Dimenidrinato + Cloridrato de Piridoxina + Glicose + Frutose'
    )
    .replace(
      /^Tiamina \(B1\) \+ Piridoxina \(B6\) \+ Cianocobalamina \(B12\)$/i,
      'Cloridrato de Tiamina + Cloridrato de Piridoxina + Cianocobalamina'
    );

  return formatOfficialDcbSaltOrder(cleaned);
}

const PROTECTED_INORGANIC_OR_CLINICAL_SALTS_REGEX =
  /\b(?:cloreto\s+de\s+(?:s[oó]dio|pot[aá]ssio|c[aá]lcio|magn[eé]sio)|bicarbonato\s+de\s+s[oó]dio|sulfato\s+de\s+(?:magn[eé]sio|zinco|cobre|b[aá]rio)|sulfato\s+ferroso|glic?conato\s+de\s+c[aá]lcio|gluconato\s+de\s+c[aá]lcio|carbonato\s+de\s+(?:l[ií]tio|c[aá]lcio)|permanganato\s+de\s+pot[aá]ssio|hidr[oó]xido\s+de\s+(?:alum[ií]nio|magn[eé]sio)|fosfato\s+de\s+(?:s[oó]dio|pot[aá]ssio)|citrato\s+de\s+(?:s[oó]dio|pot[aá]ssio|c[aá]lcio)|nitroprussiato\s+de\s+s[oó]dio|laurilsulfato\s+de\s+s[oó]dio|valproato\s+de\s+s[oó]dio|sulfadiazina\s+de\s+prata|sacarato\s+de\s+hidr[oó]xido\s+f[eé]rrico|sais\s+para\s+reidrata[cç][aã]o\s+oral|solu[cç][aã]o\s+de\s+ringer|dinitrato\s+de\s+isossorbida|mononitrato\s+de\s+isossorbida|benzilpenicilina\s+(?:benzatina|pot[aá]ssica))\b/i;

const LEADING_PHARMACEUTICAL_SALT_REGEX =
  /^(?:succinato\s+s[oó]dico|fosfato\s+diss[oó]dico|fosfato\s+s[oó]dico|dicloridrato|cloridrato|cloreto|sulfato|bissulfato|metilsulfato|besilato|maleato|fosfato|succinato|citrato|hemitartarato|tartarato|hemifumarato|fumarato|butilbrometo|bromidrato|brometo|mesilato|dipropionato|propionato|valerato|acetato|benzoato|oxalato|estearato|palmitato|decanoato|pamoato|tosilato|furoato|lactato|nitrato)\s+de\s+/i;

const TRAILING_OR_INLINE_HYDRATE_AND_SALT_REGEX =
  /\b(?:(?:mono|di|tri|tetra|penta|hexa|hemi|sesqui)-?h?idratad[ao]|anidr[ao]|diss[oó]dic[ao]|monoss[oó]dic[ao]|s[oó]dic[ao]|pot[aá]ssic[ao]|c[aá]lcic[ao]|dietilam[oô]nio|trometamol|meglumina|hiclato|dicloridrato|cloridrato|cloridr\.?|hemitartarato|hemitart\.?|tartarato|tart\.?|hemifumarato|hemifumar\.?|fumarato|fumar\.?|butilbrometo|bromidrato|brometo|brom\.?|fosfato|fosf\.?|succinato|succ\.?|bissulfato|bissulf\.?|metilsulfato|metilsulf\.?|sulfato|sulf\.?|besilato|besil\.?|maleato|mal\.?|citrato|citr\.?|mesilato|dipropionato|propionato|valerato|acetato|benzoato|oxalato|estearato|palmitato|decanoato|pamoato|tosilato|furoato)\b/gi;

/**
 * Remove sais farmacêuticos e estados de hidratação (ex: Cloridrato, Monoidratada,
 * Brometo de, Hemitartarato, Fosfato de, Fumarato de, Sódica, Potássica, etc.)
 * exclusivamente para exibição limpa nas etiquetas de Bins de Medicamentos,
 * preservando Cloreto de Sódio e demais sais minerais/eletrólitos inorgânicos.
 */
export function stripPharmaceuticalSaltsForBin(rawDcb: string): string {
  if (!rawDcb) return '';

  const segments = rawDcb.split(/\s+\+\s+/);
  const cleanedSegments = segments.map((seg) => {
    const trimmed = seg.trim();
    if (!trimmed) return trimmed;

    if (PROTECTED_INORGANIC_OR_CLINICAL_SALTS_REGEX.test(trimmed)) {
      return trimmed;
    }

    let result = trimmed;

    // 1. Remove prefixos de sal (ex: "Cloridrato de ", "Brometo de ", "Succinato Sódico de ")
    for (let i = 0; i < 2; i++) {
      const next = result.replace(LEADING_PHARMACEUTICAL_SALT_REGEX, '').trim();
      if (next === result) break;
      result = next;
    }

    // 2. Remove prefixo "Trometamol " (ex: "Trometamol Cetorolaco" -> "Cetorolaco")
    result = result.replace(/^trometamol\s+/i, '').trim();

    // 3. Remove sufixos de contra-íon "de Sódio / de Potássio / de Cálcio" em fármacos orgânicos
    result = result
      .replace(
        /\s+de\s+(?:s[oó]dio|pot[aá]ssio|c[aá]lcio|magn[eé]sio|alum[ií]nio|dietilam[oô]nio|meglumina|trometamol|lisina)\b/gi,
        ''
      )
      .trim();

    // 4. Remove hidratos e adjetivos/substantivos de sal residuais
    result = result
      .replace(TRAILING_OR_INLINE_HYDRATE_AND_SALT_REGEX, ' ')
      .replace(/\s+\b(?:s[oó]d|pot|c[aá]lc)\.?(?=\s|$)/gi, ' ')
      .replace(/\s+de\s*$/i, '')
      .replace(/^\s*de\s+/i, '')
      .replace(/\s{2,}/g, ' ')
      .trim();

    if (!result || result.length < 2) {
      return trimmed;
    }

    return result.charAt(0).toUpperCase() + result.slice(1);
  });

  return cleanedSegments.join(' + ');
}

/**
 * Expande abreviações em textos exibidos na etiqueta para nunca mostrar termos abreviados.
 */
export function expandLabelAbbreviations(text: string): string {
  if (!text) return '';
  return text
    .replace(/\bc\/\s*/gi, 'com ')
    .replace(/\bp\/\s*/gi, 'para ')
    .replace(/\bs\/\s*/gi, 'sem ')
    .replace(/\bunid\.?\b/gi, 'unidades')
    .replace(/\bUND\.?\b/g, 'unidades')
    .replace(/\bTAM\.?\s*/gi, 'Tamanho ')
    .replace(/\bCOMP\.?\b/gi, 'Comprimido')
    .replace(/\bCAP\.?\b/gi, 'Cápsula')
    .replace(/\bAMP\.?\b/gi, 'Ampola')
    .replace(/\bFR\.?\b/gi, 'Frasco')
    .replace(/\bFA\b/g, 'Frasco-Ampola')
    .replace(/\bFLAC\.?\b/gi, 'Flaconete')
    .replace(/\bSER\.?\b/gi, 'Seringa')
    .replace(/\bENV\.?\b/gi, 'Envelope')
    .replace(/\bTB\b/g, 'Tubo')
    .replace(/\bLT\b/g, 'Lata')
    .replace(/\bPC\b/g, 'Pacote')
    .replace(/\bCX\b/g, 'Caixa')
    .replace(/\bRL\b/g, 'Rolo')
    .replace(/\b\(EV\)/gi, '(Endovenoso)')
    .replace(/\b\(IM\)/gi, '(Intramuscular)')
    .replace(/\b\(SC\)/gi, '(Subcutâneo)')
    .replace(/\b\(IV\)/gi, '(Intravenoso)')
    .replace(/\bIV\/IM\b/gi, 'Intravenoso / Intramuscular')
    .replace(/\bEV\b/g, 'Endovenoso')
    .replace(/\bIM\b/g, 'Intramuscular')
    .replace(/\bSC\b/g, 'Subcutâneo')
    .replace(/\bIV\b/g, 'Intravenoso')
    .replace(/\bPORT\.?\s*344\b/gi, 'Portaria 344/98')
    .replace(/\b\(MAV\)/gi, '(Alta Vigilância)')
    .replace(/\(\s*>\s*(\d+)\s*anos\s*\)/gi, '(acima de $1 anos)')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

interface BrandRule {
  match: (normalizedDcb: string, normalizedForm: string) => boolean;
  brands: string;
}

/**
 * Regras de mapeamento de Princípio Ativo (DCB) -> até 3 Nomes Comerciais Brasileiros
 * (Medicamento de Referência ANVISA e/ou Similares consagrados; sem marcas genéricas).
 */
const BRAZILIAN_BRAND_RULES: BrandRule[] = [
  // Associações específicas primeiro (mais específicas antes das simples)
  {
    match: (d) => d.includes('amoxicilina') && d.includes('clavulan'),
    brands: 'Clavulin, Sigma-Clav, Novamox',
  },
  {
    match: (d) => d.includes('ampicilina') && d.includes('sulbactam'),
    brands: 'Unasyn, Ampisul',
  },
  {
    match: (d) => d.includes('piperacilina') && d.includes('tazobactam'),
    brands: 'Tazocin, Tazpen',
  },
  {
    match: (d) => d.includes('sulfametoxazol') && (d.includes('trimetoprima') || d.includes('trimetroprima')),
    brands: 'Bactrim, Infectrin, Bac-Sulfitrin',
  },
  {
    match: (d) => d.includes('ciprofloxacino') && d.includes('hidrocortisona'),
    brands: 'Otociriax, Cipro HC',
  },
  {
    match: (d) => d.includes('ciprofloxacino') && d.includes('dexametasona'),
    brands: 'Cilodex, Maxiflox-D',
  },
  {
    match: (d) => d.includes('colagenase') && d.includes('cloranfenicol'),
    brands: 'Iruxol, Kollagenase',
  },
  {
    match: (d) => d.includes('neomicina') && d.includes('bacitracina'),
    brands: 'Nebacetin, Cicatrene, Neomicon',
  },
  {
    match: (d) => d.includes('nirmatrelvir') && d.includes('ritonavir'),
    brands: 'Paxlovid',
  },
  {
    match: (d) => d.includes('paracetamol') && d.includes('codeina'),
    brands: 'Tylex, Paco, Codex',
  },
  {
    match: (d) => d.includes('tenofovir') && d.includes('lamivudina'),
    brands: 'Duplivir',
  },
  {
    match: (d) => d.includes('sacubitril') && d.includes('valsartana'),
    brands: 'Entresto',
  },
  {
    match: (d) => d.includes('formoterol') && d.includes('budesonida'),
    brands: 'Alenia, Symbicort, Foraseq',
  },
  {
    match: (d) => d.includes('levodopa') && d.includes('benserazida'),
    brands: 'Prolopa, Ekson',
  },
  {
    match: (d) => d.includes('escopolamina') && d.includes('dipirona'),
    brands: 'Buscopan Composto, Buscoduo',
  },
  {
    match: (d) => d.includes('dimenidrinato') && d.includes('glicose'),
    brands: 'Dramin B6 DL',
  },
  {
    match: (d) => d.includes('dimenidrinato'),
    brands: 'Dramin B6, Dramin',
  },
  {
    match: (d) => d.includes('diosmina') && d.includes('hesperidina'),
    brands: 'Daflon, Diosmin, Flavonid',
  },
  {
    match: (d) => d.includes('bupivacaina') && d.includes('glicose'),
    brands: 'Neocaína Pesada, Marcaína Pesada',
  },
  {
    match: (d) => d.includes('bupivacaina'),
    brands: 'Neocaína, Marcaína',
  },
  {
    match: (d) => d.includes('lidocaina') && d.includes('epinefrina'),
    brands: 'Xylestesin com Epinefrina, Xylocaína com Epinefrina',
  },
  {
    match: (d) => d.includes('lidocaina') && (d.includes('spray') || d.includes('10%')),
    brands: 'Xylestesin Spray, Xylocaína Spray',
  },
  {
    match: (d) => d.includes('lidocaina') && d.includes('geleia'),
    brands: 'Xylestesin Geleia, Xylocaína Geleia',
  },
  {
    match: (d) => d.includes('lidocaina'),
    brands: 'Xylestesin, Xylocaína',
  },
  {
    match: (d) => d.includes('sorbitol') && d.includes('laurilsulfato'),
    brands: 'Minilax',
  },
  {
    match: (d) => d.includes('tiamina') && d.includes('piridoxina') && d.includes('cianocobalamina'),
    brands: 'Citoneurin, Nevrix, Cronobê Complexo',
  },
  {
    match: (d) => d.includes('fosfato de sodio') || d.includes('fosfato de sodico'),
    brands: 'Phosfoenema, Fleet Enema',
  },

  // Antimicrobianos (A-Z)
  { match: (d) => d.includes('aciclovir'), brands: 'Zovirax, Aciclor, Ezopen' },
  { match: (d) => d.includes('amicacina'), brands: 'Novamin, Amicacilon' },
  { match: (d) => d.includes('amoxicilina'), brands: 'Amoxil, Velamox, Hiconcil' },
  { match: (d) => d.includes('ampicilina'), brands: 'Binotal, Amplacilina, Ampicil' },
  { match: (d) => d.includes('anfotericina b'), brands: 'Anforicin B, Fungizon' },
  { match: (d) => d.includes('azitromicina'), brands: 'Zitromax, Astro, Azi' },
  { match: (d) => d.includes('benzilpenicilina benzatina'), brands: 'Benzetacil, Longacilin' },
  { match: (d) => d.includes('benzilpenicilina potassica'), brands: 'Megapen, Aricilina' },
  { match: (d) => d.includes('cefalexina'), brands: 'Keflex, Cefalexin, Cefagel' },
  { match: (d) => d.includes('cefazolina'), brands: 'Kefazol, Cezolin, Fazolon' },
  { match: (d) => d.includes('cefepima'), brands: 'Maxcef, Cefepim, Cemax' },
  { match: (d) => d.includes('ceftazidima') && d.includes('avibactam'), brands: 'Torgena, Zavicefta' },
  { match: (d) => d.includes('ceftriaxona'), brands: 'Rocefin, Triaxton, Keftron' },
  { match: (d) => d.includes('ciprofloxacino'), brands: 'Cipro, Proflox, Quinoflox' },
  { match: (d) => d.includes('claritromicina'), brands: 'Klaricid, Clarix, Claritrol' },
  { match: (d) => d.includes('clindamicina'), brands: 'Dalacin C, Clindabiotic, Clindamin-C' },
  { match: (d) => d.includes('doxiciclina'), brands: 'Vibramicina, Doxiclin, Protectina' },
  { match: (d) => d.includes('oseltamivir'), brands: 'Tamiflu' },
  { match: (d) => d.includes('gentamicina'), brands: 'Garamicina, Gentamisan, Gentaplus' },
  { match: (d) => d.includes('ivermectina'), brands: 'Revectina, Ivermec, Vermectil' },
  { match: (d) => d.includes('levofloxacino'), brands: 'Levaquin, Tavanic, Tamiram' },
  { match: (d) => d.includes('meropenem'), brands: 'Meronem, Merozen, Zylpen' },
  { match: (d) => d.includes('metronidazol'), brands: 'Flagyl, Helmizol, Metroniflex' },
  { match: (d) => d.includes('mupirocina'), brands: 'Bactroban, Bacrocin' },
  { match: (d) => d.includes('nitazoxanida'), brands: 'Annita, Anita, Nitazox' },
  { match: (d) => d.includes('oxacilina'), brands: 'Staficilin-N, Oxanon' },
  { match: (d) => d.includes('polimixina b'), brands: 'Bedfordpoly B, Polimixina B Cristália' },
  { match: (d) => d.includes('rifamicina'), brands: 'Rifocina, Rifotrat, Rifamed' },
  { match: (d) => d.includes('secnidazol'), brands: 'Secnidal, Deprozol, Secnidaz' },
  { match: (d) => d.includes('sulfadiazina de prata'), brands: 'Dermazine, Dermacerium, Pratazine' },
  { match: (d) => d.includes('teicoplanina'), brands: 'Targocid, Teicoplan' },
  { match: (d) => d.includes('tobramicina'), brands: 'Tobrex, Tobradex, Tobramil' },
  { match: (d) => d.includes('vancomicina'), brands: 'Vancocina CP, Vancoson, Vancomax' },

  // Psicotrópicos e Portaria 344/98 (A-Z)
  { match: (d) => d.includes('amitriptilina'), brands: 'Tryptanol, Amytril, Protanol' },
  { match: (d) => d.includes('carbonato de litio'), brands: 'Carbolitium, Carbolim' },
  { match: (d) => d.includes('clonazepam'), brands: 'Rivotril, Clonotril, Navotrax' },
  { match: (d) => d.includes('clorpromazina'), brands: 'Amplictil, Longactil' },
  { match: (d) => d.includes('desvenlafaxina'), brands: 'Pristiq, Deller, Elifore' },
  { match: (d) => d.includes('dexmedetomidina'), brands: 'Precedex, Dexdor' },
  { match: (d) => d.includes('diazepam'), brands: 'Valium, Dienpax, Compaz' },
  { match: (d) => d.includes('dolutegravir'), brands: 'Tivicay' },
  { match: (d) => d.includes('duloxetina'), brands: 'Cymbalta, Velija, Dual' },
  { match: (d) => d.includes('escetamina'), brands: 'Ketamin S, Spravato' },
  { match: (d) => d.includes('fenitoina'), brands: 'Hidantal, Epelin, Fenital' },
  { match: (d) => d.includes('fenobarbital'), brands: 'Gardenal, Fenocris, Edhanol' },
  { match: (d) => d.includes('fentanila') || d.includes('fentanil'), brands: 'Fentanil, Fentanest, Durogesic' },
  { match: (d) => d.includes('fluoxetina'), brands: 'Prozac, Daforin, Fluxene' },
  { match: (d) => d.includes('haloperidol'), brands: 'Haldol, Halo' },
  { match: (d) => d.includes('levetiracetam'), brands: 'Keppra, Koper, Levetir' },
  { match: (d) => d.includes('midazolam'), brands: 'Dormonid, Dormire, Dormium' },
  { match: (d) => d.includes('misoprostol'), brands: 'Prostokos, Cytotec' },
  { match: (d) => d.includes('morfina'), brands: 'Dimorf' },
  { match: (d) => d.includes('pregabalina'), brands: 'Lyrica, Prebictal, Dorene' },
  { match: (d) => d.includes('quetiapina'), brands: 'Seroquel, Quetipin, Queropax' },
  { match: (d) => d.includes('risperidona'), brands: 'Risperdal, Zargus, Riss' },
  { match: (d) => d.includes('sertralina'), brands: 'Zoloft, Assert, Tolrest' },
  { match: (d) => d.includes('tramadol'), brands: 'Tramal, Sylador, Sensitram' },
  { match: (d) => d.includes('trazodona'), brands: 'Donaren, Donaren Retard, Loredon' },
  { match: (d) => d.includes('valproato de sodio'), brands: 'Depakene, Valpakine, Torval CR' },
  { match: (d) => d.includes('carbamazepina'), brands: 'Tegretol, Tegretard' },
  { match: (d) => d.includes('alprazolam'), brands: 'Frontal, Apraz, Tranquinal' },
  { match: (d) => d.includes('lorazepam'), brands: 'Lorax, Mesmerin' },

  // Medicamentos Gerais (A-Z)
  { match: (d) => d.includes('acebrofilina'), brands: 'Brondilat, Filinar, Expec' },
  { match: (d) => d.includes('acetilcisteina'), brands: 'Fluimucil, Flucistein, Aires' },
  { match: (d) => d.includes('acido acetilsalicilico'), brands: 'Aspirina Prevent, Somalgin Cardio, AAS Protect' },
  { match: (d) => d.includes('acido ascorbico'), brands: 'Cewin, Redoxon, Energil C' },
  { match: (d) => d.includes('acido tranexamico'), brands: 'Transamin, Hemoblock' },
  { match: (d) => d.includes('adenosina'), brands: 'Adenocard' },
  { match: (d) => d.includes('albumina humana'), brands: 'Plasbumin, Alburex, Flexbumin' },
  { match: (d) => d.includes('alfaepoetina'), brands: 'Eprex, Hemax, Eritromax' },
  { match: (d) => d.includes('alfaporactanto'), brands: 'Curosurf' },
  { match: (d) => d.includes('alopurinol'), brands: 'Zyloric, Lopurax, Allopur' },
  { match: (d) => d.includes('alteplase'), brands: 'Actilyse' },
  { match: (d) => d.includes('ambroxol'), brands: 'Mucosolvan, Ambroxmel, Neossolvan' },
  { match: (d) => d.includes('amiodarona'), brands: 'Atlansil, Ancoron, Miodaron' },
  { match: (d) => d.includes('anlodipino'), brands: 'Norvasc, Pressat, Cordarex' },
  { match: (d) => d.includes('atenolol'), brands: 'Atenol, Angipress, Ablok' },
  { match: (d) => d.includes('atorvastatina'), brands: 'Lipitor, Citalor, Kolevance' },
  { match: (d) => d.includes('atropina'), brands: 'Atropion, Pasmodex' },
  { match: (d) => d.includes('beclometasona'), brands: 'Clenil HFA, Clenil A, Beclosol' },
  { match: (d) => d.includes('betaistina'), brands: 'Labirin, Betaserc, Betina' },
  { match: (d) => d.includes('bisoprolol'), brands: 'Concor, Concardio' },
  { match: (d) => d.includes('bromexina'), brands: 'Bisolvon, Bromexin' },
  { match: (d) => d.includes('bromoprida'), brands: 'Digesan, Plamet, Pangest' },
  { match: (d) => d.includes('captopril'), brands: 'Capoten, Captil, Captopron' },
  { match: (d) => d.includes('carmelose'), brands: 'Fresh Tears, Lacrifilm, Ecofilm' },
  { match: (d) => d.includes('carvedilol'), brands: 'Coreg, Divelol, Cardilol' },
  { match: (d) => d.includes('cetoconazol'), brands: 'Nizoral, Cetonax, Candoral' },
  { match: (d) => d.includes('cetoprofeno'), brands: 'Profenid, Bi-Profenid, Artrinid' },
  { match: (d) => d.includes('cilostazol'), brands: 'Cebralat, Vasogard, Claudic' },
  { match: (d) => d.includes('cimetidina'), brands: 'Tagamet, Ulcedine, Cimetidan' },
  { match: (d) => d.includes('cisatracurio'), brands: 'Nimbex' },
  { match: (d) => d.includes('clonidina'), brands: 'Atensina, Clonidin' },
  { match: (d) => d.includes('clopidogrel'), brands: 'Plavix, Plagrel, Iscover' },
  { match: (d) => d.includes('clorexidina') && (d.includes('colutorio') || d.includes('bucal')), brands: 'Periogard, Noplak' },
  { match: (d) => d.includes('clorexidina'), brands: 'Riohex, Clorohex' },
  { match: (d) => d.includes('flunarizina'), brands: 'Vertix, Flunarin, Sibelium' },
  { match: (d) => d.includes('clortalidona'), brands: 'Higroton, Clortalil' },
  { match: (d) => d.includes('colchicina'), brands: 'Colchis, Colcitrat' },
  { match: (d) => d.includes('complexo') && d.includes('b'), brands: 'Hyplex B, Beneroc' },
  { match: (d) => d.includes('dantroleno'), brands: 'Dantrolen' },
  { match: (d) => d.includes('dapagliflozina'), brands: 'Forxiga, Edistride' },
  { match: (d) => d.includes('deslanosideo'), brands: 'Cedilanide, Deslanol' },
  { match: (d) => d.includes('desloratadina'), brands: 'Desalex, Esalerg, Deslorana' },
  { match: (d) => d.includes('dexametasona'), brands: 'Decadron, Dexason, Cortidex' },
  { match: (d) => d.includes('dexclorfeniramina'), brands: 'Polaramine, Histamin, Celestrat' },
  { match: (d) => d.includes('dexpantenol'), brands: 'Bepantol, Bepantriz, Probentol' },
  { match: (d) => d.includes('diclofenaco dietilamonio'), brands: 'Cataflam Emulgel, Voltaren Emulgel, Biofenac Gel' },
  { match: (d) => d.includes('diclofenaco'), brands: 'Voltaren, Cataflam, Biofenac' },
  { match: (d) => d.includes('digoxina'), brands: 'Lanoxin, Digobal' },
  { match: (d) => d.includes('dipirona'), brands: 'Novalgina, Anador, Maxalgina' },
  { match: (d) => d.includes('dobutamina'), brands: 'Dobutrex, Dobutanil' },
  { match: (d) => d.includes('domperidona'), brands: 'Motilium, Peridal, Domperix' },
  { match: (d) => d.includes('dopamina'), brands: 'Revivan, Dopacris' },
  { match: (d) => d.includes('efedrina'), brands: 'Unifedrine, Efedrin' },
  { match: (d) => d.includes('enalapril'), brands: 'Renitec, Eupressin, Pressotec' },
  { match: (d) => d.includes('enoxaparina'), brands: 'Clexane, Versa, Heparinox' },
  { match: (d) => d.includes('epinefrina'), brands: 'Drenalin, Adren' },
  { match: (d) => d.includes('escopolamina'), brands: 'Buscopan, Belscopan' },
  { match: (d) => d.includes('espironolactona'), brands: 'Aldactone, Spiroctan, Diacqua' },
  { match: (d) => d.includes('etilefrina'), brands: 'Efortil, Etilen' },
  { match: (d) => d.includes('etomidato'), brands: 'Hypnomidate' },
  { match: (d) => d.includes('ferripolimaltose'), brands: 'Noripurum, Neutrofer, Combiron' },
  { match: (d) => d.includes('fitomenadiona'), brands: 'Kanakion, Vita K' },
  { match: (d) => d.includes('fluconazol'), brands: 'Zoltec, Fluconeo, Flucazol' },
  { match: (d) => d.includes('flumazenil'), brands: 'Lanexat, Flumazil' },
  { match: (d) => d.includes('furosemida'), brands: 'Lasix, Furosem, Neosemid' },
  { match: (d) => d.includes('heparina'), brands: 'Hemofol, Liquemine, Heptar' },
  { match: (d) => d.includes('hidralazina'), brands: 'Apresolina, Nepresol, Lowpress' },
  { match: (d) => d.includes('hidroclorotiazida'), brands: 'Clorana, Drenol, Diurix' },
  { match: (d) => d.includes('hidrocortisona'), brands: 'Solu-Cortef, Cortisonal, Flebocortid' },
  { match: (d) => d.includes('hidroxido de aluminio'), brands: 'Pepsamar, Aldrox, Mylanta' },
  { match: (d) => d.includes('ibuprofeno'), brands: 'Alivium, Advil, Buscofem' },
  { match: (d) => d.includes('imunoglobulina humana anti-d'), brands: 'Rhophylac, Matergam, Partogama' },
  { match: (d) => d.includes('imunoglobulina humana'), brands: 'Octagam, Privigen, Kiovig' },
  { match: (d) => d.includes('insulina glargina'), brands: 'Lantus, Basaglar, Toujeo' },
  { match: (d) => d.includes('insulina') && d.includes('asparte'), brands: 'NovoRapid, Fiasp' },
  { match: (d) => d.includes('insulina') && d.includes('nph'), brands: 'Humulin N, Novolin N' },
  { match: (d) => d.includes('insulina') && d.includes('regular'), brands: 'Humulin R, Novolin R' },
  { match: (d) => d.includes('ipratropio'), brands: 'Atrovent, Ares, Iprabon' },
  { match: (d) => d.includes('isossorbida'), brands: 'Isordil, Angil, Monocordil' },
  { match: (d) => d.includes('isoxsuprina'), brands: 'Inibina' },
  { match: (d) => d.includes('lactulose'), brands: 'Lactulona, Farlac, Pentalac' },
  { match: (d) => d.includes('levotiroxina'), brands: 'Puran T4, Euthyrox, Synthroid' },
  { match: (d) => d.includes('loperamida'), brands: 'Imosec, Diasec, Kaosec' },
  { match: (d) => d.includes('loratadina'), brands: 'Claritin, Lergitec, Histadin' },
  { match: (d) => d.includes('losartana'), brands: 'Cozaar, Aradois, Torlós' },
  { match: (d) => d.includes('metilergometrina'), brands: 'Methergin, Ergometrin' },
  { match: (d) => d.includes('trimebutina'), brands: 'Digedrat, Debridat' },
  { match: (d) => d.includes('meloxicam'), brands: 'Movatec, Bioflac, Meloxil' },
  { match: (d) => d.includes('metildopa'), brands: 'Aldomet, Metilpress' },
  { match: (d) => d.includes('metilprednisolona'), brands: 'Solu-Medrol, Predmetil, Unimedrol' },
  { match: (d) => d.includes('metoclopramida'), brands: 'Plasil, Eucil, Plagex' },
  { match: (d) => d.includes('metformina'), brands: 'Glifage, Glucoformin, Dimefor' },
  { match: (d) => d.includes('metoprolol') && d.includes('succinato'), brands: 'Selozok' },
  { match: (d) => d.includes('metoprolol'), brands: 'Seloken, Lopressor' },
  { match: (d) => d.includes('micafungina'), brands: 'Mycamine' },
  { match: (d) => d.includes('montelucaste'), brands: 'Singulair, Montelair, Piemont' },
  { match: (d) => d.includes('moxifloxacino'), brands: 'Avalox, Vigamox' },
  { match: (d) => d.includes('naloxona'), brands: 'Narcan' },
  { match: (d) => d.includes('neostigmina'), brands: 'Prostigmine, Normastig' },
  { match: (d) => d.includes('nifedipino'), brands: 'Adalat, Adalat Retard, Oxcord' },
  { match: (d) => d.includes('nimesulida'), brands: 'Nisulid, Scaflam, Cimelide' },
  { match: (d) => d.includes('nistatina'), brands: 'Micostatin, Nistomic' },
  { match: (d) => d.includes('nitroglicerina'), brands: 'Tridil, Nitradisc' },
  { match: (d) => d.includes('nitroprussiato') || d.includes('nitroprusseto'), brands: 'Nipride, Nitropress' },
  { match: (d) => d.includes('norepinefrina'), brands: 'Hyponor, Levophed, Norepine' },
  { match: (d) => d.includes('ocitocina'), brands: 'Syntocinon, Oxiton' },
  { match: (d) => d.includes('oleo mineral'), brands: 'Nujol, Mineralin' },
  { match: (d) => d.includes('omeprazol'), brands: 'Losec, Peprazol, Victrix' },
  { match: (d) => d.includes('pantoprazol'), brands: 'Pantozol, Ziprol, Adipept' },
  { match: (d) => d.includes('ondansetrona'), brands: 'Zofran, Vonau, Nausedron' },
  { match: (d) => d.includes('oxido ferrico') || d.includes('sacarato de hidroxido ferrico'), brands: 'Noripurum EV, Sucrofer' },
  { match: (d) => d.includes('paracetamol'), brands: 'Tylenol, Dôrico, Sonridor' },
  { match: (d) => d.includes('permetrina'), brands: 'Kwell, Nedax, Permetrin' },
  { match: (d) => d.includes('potassio') && (d.includes('600') || d.includes('6%') || d.includes('oral')), brands: 'Slow-K, Ionclor' },
  { match: (d) => d.includes('prednisolona'), brands: 'Predsim, Prelone, Predmicin' },
  { match: (d) => d.includes('prednisona'), brands: 'Meticorten, Corticorten, Artinizona' },
  { match: (d) => d.includes('progesterona'), brands: 'Utrogestan, Evocanil, Junno' },
  { match: (d) => d.includes('prometazina'), brands: 'Fenergan, Pamergan, Profergan' },
  { match: (d) => d.includes('propatilnitrato'), brands: 'Sustrate' },
  { match: (d) => d.includes('propofol'), brands: 'Diprivan, Propovan, Provive' },
  { match: (d) => d.includes('propranolol'), brands: 'Inderal, Rebaten, Propranol' },
  { match: (d) => d.includes('protamina'), brands: 'Protamina 1000' },
  { match: (d) => d.includes('racecadotrila'), brands: 'Tiorfan' },
  { match: (d) => d.includes('rivaroxabana'), brands: 'Xarelto, Xabana, Rivarox' },
  { match: (d) => d.includes('rocuronio'), brands: 'Esmeron, Rocuron' },
  { match: (d) => d.includes('ropivacaina'), brands: 'Naropin, Ropi' },
  { match: (d) => d.includes('saccharomyces'), brands: 'Floratil, Repoflor, Florax' },
  { match: (d) => d.includes('salbutamol'), brands: 'Aerolin, Aerojet' },
  { match: (d) => d.includes('sevoflurano'), brands: 'Sevorane, Sevocris' },
  { match: (d) => d.includes('simeticona'), brands: 'Luftal, Flagass, Mylicon' },
  { match: (d) => d.includes('sinvastatina'), brands: 'Zocor, Sinvastacor, Vaslip' },
  { match: (d) => d.includes('sugamadex'), brands: 'Bridion' },
  { match: (d) => d.includes('suxametonio'), brands: 'Quelicin, Succitrat' },
  { match: (d) => d.includes('tansulosina'), brands: 'Secotex, Omnic Ocas, Tansulon' },
  { match: (d) => d.includes('tenoxicam'), brands: 'Tilatil, Tenoxen, Teflan' },
  { match: (d) => d.includes('terbutalina'), brands: 'Bricanyl, Terbutil' },
  { match: (d) => d.includes('tiamina'), brands: 'Benerva, Beneum' },
  { match: (d) => d.includes('cetorolaco'), brands: 'Toragesic, Toradol, Deocil' },
  { match: (d) => d.includes('vasopressina'), brands: 'Encrise' },
];

/**
 * Resolve até 3 nomes comerciais brasileiros (Referência / Similares) para um medicamento.
 * Retorna string vazia para materiais hospitalares ou soluções básicas sem marca comercial de referência.
 */
export function resolveBrazilianCommercialNames(
  dcbName: string,
  pharmaceuticalForm = '',
  itemType?: 'Medicamento' | 'Material Hospitalar'
): string {
  if (itemType === 'Material Hospitalar') {
    return '';
  }

  const normDcb = normalizeKey(stripCommercialNamesFromDcb(dcbName));
  const normForm = normalizeKey(pharmaceuticalForm);

  for (const rule of BRAZILIAN_BRAND_RULES) {
    if (rule.match(normDcb, normForm)) {
      return limitCommercialNamesToThree(rule.brands);
    }
  }

  return '';
}

/**
 * Garante no máximo 3 nomes comerciais separados por vírgula.
 */
export function limitCommercialNamesToThree(raw: string): string {
  const parts = (raw || '')
    .split(/[,;/|]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return parts.slice(0, 3).join(', ');
}
