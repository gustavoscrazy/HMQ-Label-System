/**
 * ANVISA — Instrução Normativa - IN nº 199, de 12 de dezembro de 2022
 * (Publicada no DOU em 14/12/2022 | Edição: 234 | Seção: 1 | Página: 147)
 * URL Oficial: https://www.in.gov.br/web/dou/-/instrucao-normativa-in-n-199-de-12-de-dezembro-de-2022-450428585
 *
 * "Art. 1º Esta Instrução Normativa estabelece a Lista dos insumos farmacêuticos ativos com
 * similaridade fonética ou gráfica com outros insumos e que devem ser grafados na rotulagem
 * dos medicamentos adotando a técnica Tall Man Lettering, conforme Anexo."
 *
 * Contém exclusivamente os 202 itens oficiais do Anexo da IN nº 199/2022.
 */

export interface AnvisaIn199Item {
  item: number;
  ifa: string;
  tallMan: string;
}

export const ANVISA_IN_199_2022_ANNEX: AnvisaIn199Item[] = [
  { item: 1, ifa: 'abciximabe', tallMan: 'ABCIXimabe' },
  { item: 2, ifa: 'acetazolamida', tallMan: 'acetaZOLAMIDA' },
  { item: 3, ifa: 'acetoexamida', tallMan: 'acetoEXAMIDA' },
  { item: 4, ifa: 'aciclovir', tallMan: 'Aciclovir' },
  { item: 5, ifa: 'ácido folínico', tallMan: 'ácido FolÍNico' },
  { item: 6, ifa: 'adalimumabe', tallMan: 'ADALImumabe' },
  { item: 7, ifa: 'alentuzumabe', tallMan: 'ALENTUzumabe' },
  { item: 8, ifa: 'alfentanila', tallMan: 'ALfentanila' },
  { item: 9, ifa: 'alopurinol', tallMan: 'aloPURinol' },
  { item: 10, ifa: 'alprazolam', tallMan: 'ALPRAZolam' },
  { item: 11, ifa: 'amilorida', tallMan: 'aMILorida' },
  { item: 12, ifa: 'aminofilina', tallMan: 'amiNOFILina' },
  { item: 13, ifa: 'amiodarona', tallMan: 'amioDARONA' },
  { item: 14, ifa: 'amitriptilina', tallMan: 'amiTRIPtilina' },
  { item: 15, ifa: 'anlodipino', tallMan: 'anLODIPino' },
  { item: 16, ifa: 'aripiprazol', tallMan: 'ARIPiprazol' },
  { item: 17, ifa: 'azacitidina', tallMan: 'azaCITIDina' },
  { item: 18, ifa: 'azatioprina', tallMan: 'azaTIOprina' },
  { item: 19, ifa: 'azitromicina', tallMan: 'AZITromicina' },
  { item: 20, ifa: 'basiliximabe', tallMan: 'bASILiximabe' },
  { item: 21, ifa: 'betametasona', tallMan: 'BETAmetasona' },
  { item: 22, ifa: 'bevacizumabe', tallMan: 'BEVACizumabe' },
  { item: 23, ifa: 'bromocriptina', tallMan: 'bromoCRIPTINA' },
  { item: 24, ifa: 'bromoprida', tallMan: 'bromoPRIDA' },
  { item: 25, ifa: 'bupivacaína', tallMan: 'BUpivacaína' },
  { item: 26, ifa: 'bupropiona', tallMan: 'buPROPiona' },
  { item: 27, ifa: 'buspirona', tallMan: 'buSPIRona' },
  { item: 28, ifa: 'cabazitaxel', tallMan: 'caBAZitaxel' },
  { item: 29, ifa: 'calcitriol', tallMan: 'calciTRIOL' },
  { item: 30, ifa: 'carbamazepina', tallMan: 'carBAMazepina' },
  { item: 31, ifa: 'carboplatina', tallMan: 'CARBOplatina' },
  { item: 32, ifa: 'carvedilol', tallMan: 'carVEDilol' },
  { item: 33, ifa: 'cefalotina', tallMan: 'cefaLOTina' },
  { item: 34, ifa: 'cefazolina', tallMan: 'ceFAZolina' },
  { item: 35, ifa: 'cefotaxima', tallMan: 'cefOTAXima' },
  { item: 36, ifa: 'cefotetana', tallMan: 'cefoTEtana' },
  { item: 37, ifa: 'cefoxitina', tallMan: 'cefOXitina' },
  { item: 38, ifa: 'ceftazidima', tallMan: 'cefTAZidima' },
  { item: 39, ifa: 'ceftriaxona', tallMan: 'cefTRIAXona' },
  { item: 40, ifa: 'cetuximabe', tallMan: 'CETuximabe' },
  { item: 41, ifa: 'ciclofosfamida', tallMan: 'cicloFOSFAMida' },
  { item: 42, ifa: 'ciclosporina', tallMan: 'ciclosPORINA' },
  { item: 43, ifa: 'ciclosserina', tallMan: 'ciclosSERIna' },
  { item: 44, ifa: 'cisplatina', tallMan: 'CISplatina' },
  { item: 45, ifa: 'clobazam', tallMan: 'cloBAZam' },
  { item: 46, ifa: 'clomipramina', tallMan: 'clomiPRAmina' },
  { item: 47, ifa: 'clonazepam', tallMan: 'clonazePAM' },
  { item: 48, ifa: 'clonidina', tallMan: 'cloNIDina' },
  { item: 49, ifa: 'clordiazepoxido', tallMan: 'clordiazePOXIDO' },
  { item: 50, ifa: 'clorpromazina', tallMan: 'clorproMAZIna' },
  { item: 51, ifa: 'clorpropamida', tallMan: 'clorpropAMIda' },
  { item: 52, ifa: 'clozapina', tallMan: 'cloZAPina' },
  { item: 53, ifa: 'daclizumabe', tallMan: 'DACLizumabe' },
  { item: 54, ifa: 'dactinomicina', tallMan: 'DACTINomicina' },
  { item: 55, ifa: 'daptomicina', tallMan: 'DAPTOmicina' },
  { item: 56, ifa: 'dasatinibe', tallMan: 'DASAtinibe' },
  { item: 57, ifa: 'daunorrubicina', tallMan: 'DAUNOrrubicina' },
  { item: 58, ifa: 'daunorrubicina lipossomal', tallMan: 'DAUNOrrubicina LIPOSSOMAL' },
  { item: 59, ifa: 'decitabina', tallMan: 'DECitabina' },
  { item: 60, ifa: 'desmopressina', tallMan: 'DESMopressina' },
  { item: 61, ifa: 'dexametasona', tallMan: 'DEXAmetasona' },
  { item: 62, ifa: 'diazepam', tallMan: 'diazePAM' },
  { item: 63, ifa: 'difenidramina', tallMan: 'difenidrAMINA' },
  { item: 64, ifa: 'diltiazem', tallMan: 'dilTIAZem' },
  { item: 65, ifa: 'dimenidrinato', tallMan: 'dimeniDRINATO' },
  { item: 66, ifa: 'dipiridamol', tallMan: 'dipiRIDAMOL' },
  { item: 67, ifa: 'dipirona', tallMan: 'dipiRONA' },
  { item: 68, ifa: 'dobutamina', tallMan: 'DOBUTamina' },
  { item: 69, ifa: 'docebenona', tallMan: 'doceBENONA' },
  { item: 70, ifa: 'docetaxel', tallMan: 'DOCEtaxel' },
  { item: 71, ifa: 'dopamina', tallMan: 'DOPamina' },
  { item: 72, ifa: 'doxofilina', tallMan: 'doxoFILINA' },
  { item: 73, ifa: 'doxorrubicina', tallMan: 'DOXOrrubicina' },
  { item: 74, ifa: 'duloxetina', tallMan: 'DULoxetina' },
  { item: 75, ifa: 'efedrina', tallMan: 'eFEDrina' },
  { item: 76, ifa: 'epinefrina', tallMan: 'EPINEFrina' },
  { item: 77, ifa: 'epirrubicina', tallMan: 'epiRRUBicina' },
  { item: 78, ifa: 'eribulina', tallMan: 'eriBULina' },
  { item: 79, ifa: 'escitalopram', tallMan: 'ESCitalopram' },
  { item: 80, ifa: 'estreptomicina', tallMan: 'estreptoMICINA' },
  { item: 81, ifa: 'estreptoquinase', tallMan: 'estreptoQUINASE' },
  { item: 82, ifa: 'etilefrina', tallMan: 'eTILEfrina' },
  { item: 83, ifa: 'fenilefrina', tallMan: 'FENILEFrina' },
  { item: 84, ifa: 'fenobarbital', tallMan: 'FENobarbital' },
  { item: 85, ifa: 'fentanila', tallMan: 'fentaNILA' },
  { item: 86, ifa: 'flavoxato', tallMan: 'flavoxATO' },
  { item: 87, ifa: 'flufenazina', tallMan: 'fluFENAZina' },
  { item: 88, ifa: 'fluoxetina', tallMan: 'FLUoxetina' },
  { item: 89, ifa: 'fluvoxamina', tallMan: 'fluvoxaMINA' },
  { item: 90, ifa: 'ganciclovir', tallMan: 'GANciclovir' },
  { item: 91, ifa: 'gencitabina', tallMan: 'GENCITabina' },
  { item: 92, ifa: 'gentamicina', tallMan: 'GENTAmicina' },
  { item: 93, ifa: 'gliclazida', tallMan: 'gliCLAZida' },
  { item: 94, ifa: 'glimepirida', tallMan: 'gliMEPIRida' },
  { item: 95, ifa: 'guaifenesina', tallMan: 'guaiFENesina' },
  { item: 96, ifa: 'guanfacina', tallMan: 'guanFACINA' },
  { item: 97, ifa: 'haloperidol', tallMan: 'haloPERidol' },
  { item: 98, ifa: 'hidralazina', tallMan: 'hidrALAZINA' },
  { item: 99, ifa: 'hidroclorotiazida', tallMan: 'hidroCLOROtiazida' },
  { item: 100, ifa: 'hidrocodona', tallMan: 'HIDROcodona' },
  { item: 101, ifa: 'hidromorfona', tallMan: 'HIDROmorfona' },
  { item: 102, ifa: 'hidroxiprogesterona', tallMan: 'HIDROXIprogesterona' },
  { item: 103, ifa: 'hidroxizina', tallMan: 'hidrOXIzina' },
  { item: 104, ifa: 'idarrubicina', tallMan: 'IDArrubicina' },
  { item: 105, ifa: 'idarucizumabe', tallMan: 'idaruCIZUmabe' },
  { item: 106, ifa: 'infliximabe', tallMan: 'inFLIXimabe' },
  { item: 107, ifa: 'ipratrópio', tallMan: 'IPRAtrópio' },
  { item: 108, ifa: 'isotretinoina', tallMan: 'ISOtretinoina' },
  { item: 109, ifa: 'lamivudina', tallMan: 'lamiVUDina' },
  { item: 110, ifa: 'lamotrigina', tallMan: 'lamoTRIgina' },
  { item: 111, ifa: 'lapatinibe', tallMan: 'LAPAtinibe' },
  { item: 112, ifa: 'levetiracetam', tallMan: 'levETIRAcetam' },
  { item: 113, ifa: 'levobupivacaína', tallMan: 'LEVOBupivacaína' },
  { item: 114, ifa: 'levocarnitina', tallMan: 'levOCARNitina' },
  { item: 115, ifa: 'levofloxacina', tallMan: 'levoFLOXacina' },
  { item: 116, ifa: 'levomepromazina', tallMan: 'levoMEPROmazina' },
  { item: 117, ifa: 'levotiroxina', tallMan: 'levoTIROXina' },
  { item: 118, ifa: 'linaclotida', tallMan: 'linaCLOtida' },
  { item: 119, ifa: 'linagliptina', tallMan: 'linaGLIPtina' },
  { item: 120, ifa: 'lorazepam', tallMan: 'LORazepam' },
  { item: 121, ifa: 'medroxiprogesterona', tallMan: 'medroxiPROGESTERona' },
  { item: 122, ifa: 'metazolamida', tallMan: 'metazolAMIDA' },
  { item: 123, ifa: 'metformina', tallMan: 'metFORMINA' },
  { item: 124, ifa: 'metilprednisolona', tallMan: 'metilPREDNISolona' },
  { item: 125, ifa: 'metiltestosterona', tallMan: 'metilTESTOSTErona' },
  { item: 126, ifa: 'metiprilona', tallMan: 'metiPRILona' },
  { item: 127, ifa: 'metirapona', tallMan: 'metiraPONA' },
  { item: 128, ifa: 'metirosina', tallMan: 'metirOSINA' },
  { item: 129, ifa: 'metolazona', tallMan: 'metOLazona' },
  { item: 130, ifa: 'metotrexato', tallMan: 'metoTREXATO' },
  { item: 131, ifa: 'metronidazol', tallMan: 'metroNIDAZOL' },
  { item: 132, ifa: 'mifepristona', tallMan: 'miFEPRIStona' },
  { item: 133, ifa: 'migalastate', tallMan: 'migALAstate' },
  { item: 134, ifa: 'miglustate', tallMan: 'migLUstate' },
  { item: 135, ifa: 'misoprostol', tallMan: 'miSOPROStol' },
  { item: 136, ifa: 'mitomicina', tallMan: 'mitoMIcina' },
  { item: 137, ifa: 'mitoxantrona', tallMan: 'mitoXANTRONA' },
  { item: 138, ifa: 'moxifloxacino', tallMan: 'MOXifloxacino' },
  { item: 139, ifa: 'nicardipino', tallMan: 'niCARdipino' },
  { item: 140, ifa: 'nifedipino', tallMan: 'NiFEDipino' },
  { item: 141, ifa: 'nimodipina', tallMan: 'niMODipina' },
  { item: 142, ifa: 'nimodipino', tallMan: 'niMODipino' },
  { item: 143, ifa: 'nitroglicerina', tallMan: 'nitroGLICERINA' },
  { item: 144, ifa: 'nitroprussiato', tallMan: 'nitroPRUSSIATO' },
  { item: 145, ifa: 'norepinefrina', tallMan: 'NOREPinefrina' },
  { item: 146, ifa: 'norfloxacino', tallMan: 'NORfloxacino' },
  { item: 147, ifa: 'nortriptilina', tallMan: 'NORTriptilina' },
  { item: 148, ifa: 'olanzapina', tallMan: 'OLANZapina' },
  { item: 149, ifa: 'oxaliplatina', tallMan: 'OXALiplatina' },
  { item: 150, ifa: 'oxcarbazepina', tallMan: 'OXcarbazepina' },
  { item: 151, ifa: 'oxicodona', tallMan: 'oxiCODONA' },
  { item: 152, ifa: 'oximorfona', tallMan: 'oxiMORfona' },
  { item: 153, ifa: 'paclitaxel', tallMan: 'PACLitaxel' },
  { item: 154, ifa: 'paroxetina', tallMan: 'PARoxetina' },
  { item: 155, ifa: 'pazopanibe', tallMan: 'PAZOPanibe' },
  { item: 156, ifa: 'pemetrexede', tallMan: 'PEMEtrexede' },
  { item: 157, ifa: 'penicilamina', tallMan: 'penicilAMINA' },
  { item: 158, ifa: 'penicilina G benzatina', tallMan: 'penicilina G BENZATINA' },
  { item: 159, ifa: 'penicilina G cristalina', tallMan: 'penicilina G CRISTALINA' },
  { item: 160, ifa: 'pentobarbital', tallMan: 'PENTobarbital' },
  { item: 161, ifa: 'pioglitazona', tallMan: 'PIOglitazona' },
  { item: 162, ifa: 'ponatinibe', tallMan: 'PONATinibe' },
  { item: 163, ifa: 'pralatrexato', tallMan: 'PRALAtrexato' },
  { item: 164, ifa: 'predinisona', tallMan: 'prediniSONA' },
  { item: 165, ifa: 'prednisolona', tallMan: 'prednisOLONA' },
  { item: 166, ifa: 'quetiapina', tallMan: 'QUEtiapina' },
  { item: 167, ifa: 'quinidina', tallMan: 'quiNIDina' },
  { item: 168, ifa: 'quinina', tallMan: 'quiNINA' },
  { item: 169, ifa: 'rabeprazol', tallMan: 'RABEprazol' },
  { item: 170, ifa: 'ranitidina', tallMan: 'raNITIdina' },
  { item: 171, ifa: 'rifamicina', tallMan: 'rifaMICina' },
  { item: 172, ifa: 'rifampicina', tallMan: 'rifAMPICina' },
  { item: 173, ifa: 'rimantadina', tallMan: 'riMANTAdina' },
  { item: 174, ifa: 'risperidona', tallMan: 'risperiDONA' },
  { item: 175, ifa: 'rituximabe', tallMan: 'riTUXimabe' },
  { item: 176, ifa: 'ropinirol', tallMan: 'rOPINIRol' },
  { item: 177, ifa: 'ropivacaína', tallMan: 'ROpivacaína' },
  { item: 178, ifa: 'rosiglitazona', tallMan: 'ROSiglitazona' },
  { item: 179, ifa: 'saxagliptina', tallMan: 'sAXagliptina' },
  { item: 180, ifa: 'sitagliptina', tallMan: 'SITagliptina' },
  { item: 181, ifa: 'sorafenibe', tallMan: 'SORAfenibe' },
  { item: 182, ifa: 'sufentanila', tallMan: 'SUFentanila' },
  { item: 183, ifa: 'sulfadiazina', tallMan: 'sulfADIAZINA' },
  { item: 184, ifa: 'sulfafurazol', tallMan: 'sulfaFURAZOL' },
  { item: 185, ifa: 'sulfassalazina', tallMan: 'sulfaSSALAzina' },
  { item: 186, ifa: 'sumatriptana', tallMan: 'SUMAtriptana' },
  { item: 187, ifa: 'sunitinibe', tallMan: 'SUNItinibe' },
  { item: 188, ifa: 'tiagabina', tallMan: 'tiaGABina' },
  { item: 189, ifa: 'tiotrópio', tallMan: 'TIOtrópio' },
  { item: 190, ifa: 'tizanidina', tallMan: 'tiZANidina' },
  { item: 191, ifa: 'tolazamida', tallMan: 'TOLAZamida' },
  { item: 192, ifa: 'tolbutamida', tallMan: 'TOLBUTamida' },
  { item: 193, ifa: 'tramadol', tallMan: 'traMADol' },
  { item: 194, ifa: 'trastuzumabe', tallMan: 'TRAStuzumabe' },
  { item: 195, ifa: 'trazodona', tallMan: 'traZODona' },
  { item: 196, ifa: 'valaciclovir', tallMan: 'valACIclovir' },
  { item: 197, ifa: 'valganciclovir', tallMan: 'valGANciclovir' },
  { item: 198, ifa: 'vasopressina', tallMan: 'VASopressina' },
  { item: 199, ifa: 'vimblastina', tallMan: 'vimBLAStina' },
  { item: 200, ifa: 'vincristina', tallMan: 'vinCRIStina' },
  { item: 201, ifa: 'vinorelbina', tallMan: 'vinORELBina' },
  { item: 202, ifa: 'zolmitriptana', tallMan: 'ZOLMitriptana' },
];

/**
 * Dicionário indexado exclusivamente pelos 202 IFAs do Anexo da IN nº 199/2022
 * (incluindo correspondências sem acento ou ortografia equivalente do mesmo IFA da lista).
 */
export const TALL_MAN_DICTIONARY: Record<string, string> = (() => {
  const dict: Record<string, string> = {};
  const sorted = [...ANVISA_IN_199_2022_ANNEX].sort(
    (a, b) => b.ifa.length - a.ifa.length
  );
  for (const entry of sorted) {
    dict[entry.ifa.toLowerCase()] = entry.tallMan;
    const unaccented = entry.ifa
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    if (!dict[unaccented]) {
      dict[unaccented] = entry.tallMan;
    }
  }
  // Variações ortográficas estritas dos mesmos IFAs da IN 199/2022:
  dict['levofloxacino'] = 'levoFLOXacino'; // item 115 (levofloxacina)
  dict['prednisona'] = 'prediniSONA'; // item 164 (predinisona -> prediniSONA na IN 199/2022)
  dict['ipatropio'] = 'IPRAtrópio'; // item 107 (ipratrópio)
  dict['ipratropio'] = 'IPRAtrópio'; // item 107 (ipratrópio)
  dict['benzilpenicilina benzatina'] = 'benzilpenicilina BENZATINA'; // item 158
  return dict;
})();

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Aplica a grafia Tall Man Lettering EXCLUSIVAMENTE para os Insumos Farmacêuticos Ativos
 * presentes na Instrução Normativa ANVISA IN nº 199, de 12 de dezembro de 2022.
 * Caso o medicamento não pertença à IN nº 199/2022, retorna `matched: false` e mantém
 * o nome DCB original sem Tall Man Lettering.
 */
export function resolveAnvisaIn199TallMan(dcbName: string): {
  matched: boolean;
  tallManName: string;
  matchedIfas: string[];
} {
  const trimmed = dcbName.trim();
  if (!trimmed) {
    return { matched: false, tallManName: trimmed, matchedIfas: [] };
  }

  const keys = Object.keys(TALL_MAN_DICTIONARY).sort(
    (a, b) => b.length - a.length
  );

  let currentText = trimmed;
  const matchedIfas: string[] = [];

  for (const key of keys) {
    const normalizedCurrent = currentText
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const normalizedKey = key
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const boundaryRegex = new RegExp(
      `(^|[^a-zA-ZÀ-ÿ])(${escapeRegex(normalizedKey)})(?=$|[^a-zA-ZÀ-ÿ])`,
      'i'
    );
    const match = normalizedCurrent.match(boundaryRegex);
    if (match && typeof match.index === 'number') {
      const prefixLen = match[1].length;
      const startIdx = match.index + prefixLen;
      const endIdx = startIdx + match[2].length;
      const replacement = TALL_MAN_DICTIONARY[key];
      currentText =
        currentText.slice(0, startIdx) +
        replacement +
        currentText.slice(endIdx);
      matchedIfas.push(key);
    }
  }

  return {
    matched: matchedIfas.length > 0,
    tallManName: currentText,
    matchedIfas,
  };
}

export function suggestTallManName(dcbName: string): string {
  return resolveAnvisaIn199TallMan(dcbName).tallManName;
}

/**
 * Conjunto de todas as grafias Tall Man oficiais do Anexo da IN nº 199/2022
 * para destacar visualmente apenas os segmentos maiúsculos dos fármacos da normativa.
 */
const OFFICIAL_TALL_MAN_WORDS: string[] = Array.from(
  new Set(Object.values(TALL_MAN_DICTIONARY))
).sort((a, b) => b.length - a.length);

export interface TallManSegment {
  text: string;
  isTallManHighlight: boolean;
  isPartOfTallManWord?: boolean;
}

/**
 * Divide o texto para renderização visual destacando EXCLUSIVAMENTE as letras maiúsculas
 * dos fármacos pertencentes à Instrução Normativa IN nº 199/2022.
 */
export function tokenizeAnvisaIn199Text(
  dcbName: string,
  tallManName: string,
  useTallMan: boolean
): TallManSegment[] {
  if (!useTallMan) {
    return [
      { text: dcbName, isTallManHighlight: false, isPartOfTallManWord: false },
    ];
  }

  // Garante que apenas os fármacos da IN nº 199/2022 recebam Tall Man Lettering
  const resolved = resolveAnvisaIn199TallMan(tallManName || dcbName);
  if (!resolved.matched) {
    return [
      { text: dcbName, isTallManHighlight: false, isPartOfTallManWord: false },
    ];
  }

  const textToRender = resolved.tallManName;

  // Localiza onde estão as palavras oficiais da IN 199/2022 dentro de textToRender
  const escapedWords = OFFICIAL_TALL_MAN_WORDS.map((w) => escapeRegex(w));
  const wordRegex = new RegExp(`(${escapedWords.join('|')})`, 'g');

  const parts = textToRender.split(wordRegex);
  const segments: TallManSegment[] = [];

  for (const part of parts) {
    if (!part) continue;
    if (OFFICIAL_TALL_MAN_WORDS.includes(part)) {
      // Dentro do IFA da IN 199/2022, destaca os blocos de letras maiúsculas (incluindo "A" em "Aciclovir" ou "ÍN" em "ácido FolÍNico")
      const subTokens = part.split(/([A-ZÀ-Ú]+)/g);
      for (const sub of subTokens) {
        if (!sub) continue;
        const isUpper = /^[A-ZÀ-Ú]+$/.test(sub);
        segments.push({
          text: sub,
          isTallManHighlight: isUpper,
          isPartOfTallManWord: true,
        });
      }
    } else {
      segments.push({
        text: part,
        isTallManHighlight: false,
        isPartOfTallManWord: false,
      });
    }
  }

  return segments;
}
