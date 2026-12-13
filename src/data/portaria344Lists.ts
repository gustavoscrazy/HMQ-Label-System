import { MedicationItem } from '../types/label';

export interface Portaria344ListInfo {
  listCode: string; // Ex: "Lista A1", "Lista A2", "Lista B1", "Lista C1", "Lista C4"
  shortTitle: string; // Ex: "Entorpecentes", "Psicotrópicos", "Controle Especial"
  fullDescription: string;
}

export const PORTARIA_344_LIST_OPTIONS: Portaria344ListInfo[] = [
  {
    listCode: 'Lista A1',
    shortTitle: 'Entorpecentes',
    fullDescription: 'Lista A1 — Substâncias Entorpecentes (Notificação de Receita A)',
  },
  {
    listCode: 'Lista A2',
    shortTitle: 'Entorpecentes (Conc. Especiais)',
    fullDescription:
      'Lista A2 — Substâncias Entorpecentes de uso permitido somente em concentrações especiais',
  },
  {
    listCode: 'Lista A3',
    shortTitle: 'Psicotrópicos (Notificação A)',
    fullDescription: 'Lista A3 — Substâncias Psicotrópicas (Notificação de Receita A)',
  },
  {
    listCode: 'Lista B1',
    shortTitle: 'Psicotrópicos',
    fullDescription: 'Lista B1 — Substâncias Psicotrópicas (Notificação de Receita B)',
  },
  {
    listCode: 'Lista B2',
    shortTitle: 'Psicotrópicos Anorexígenos',
    fullDescription:
      'Lista B2 — Substâncias Psicotrópicas Anorexígenas (Notificação de Receita B2)',
  },
  {
    listCode: 'Lista C1',
    shortTitle: 'Controle Especial',
    fullDescription:
      'Lista C1 — Outras Substâncias Sujeitas a Controle Especial (Receita de Controle Especial em 2 vias)',
  },
  {
    listCode: 'Lista C2',
    shortTitle: 'Retinoides Sistêmicos',
    fullDescription:
      'Lista C2 — Substâncias Retinoides (Notificação de Receita Especial Retinoides)',
  },
  {
    listCode: 'Lista C3',
    shortTitle: 'Imunossupressores',
    fullDescription: 'Lista C3 — Substâncias Imunossupressoras (Notificação de Receita C3)',
  },
  {
    listCode: 'Lista C4',
    shortTitle: 'Antirretrovirais',
    fullDescription:
      'Lista C4 — Substâncias Antirretrovirais (Sujeitas a Receituário do Programa DST/AIDS)',
  },
  {
    listCode: 'Lista C5',
    shortTitle: 'Anabolizantes',
    fullDescription:
      'Lista C5 — Substâncias Anabolizantes (Receita de Controle Especial em 2 vias)',
  },
];

function normalizeForMatch(text: string): string {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Regras oficiais da Portaria SVS/MS nº 344/98 e atualizações RDC ANVISA
 * para classificação da Lista a qual o princípio ativo pertence.
 */
const SUBSTANCE_LIST_RULES: Array<{
  listCode: string;
  keywords: string[];
}> = [
  // LISTA A1 — Entorpecentes
  {
    listCode: 'Lista A1',
    keywords: [
      'fentanila',
      'fentanil',
      'morfina',
      'remifentanila',
      'sufentanila',
      'alfentanila',
      'petidina',
      'meperidina',
      'metadona',
      'oxicodona',
      'hidromorfona',
      'tapentadol',
      'buprenorfina',
      'opio',
    ],
  },
  // LISTA A2 — Entorpecentes em concentrações especiais
  {
    listCode: 'Lista A2',
    keywords: [
      'tramadol',
      'codeina',
      'dextropropoxifeno',
    ],
  },
  // LISTA A3 — Psicotrópicos (Notificação A)
  {
    listCode: 'Lista A3',
    keywords: [
      'metilfenidato',
      'lisdexanfetamina',
      'modafinila',
    ],
  },
  // LISTA B1 — Psicotrópicos
  {
    listCode: 'Lista B1',
    keywords: [
      'clonazepam',
      'diazepam',
      'midazolam',
      'fenobarbital',
      'alprazolam',
      'bromazepam',
      'lorazepam',
      'nitrazepam',
      'flunitrazepam',
      'clobazam',
      'cloxazolam',
      'estazolam',
      'flurazepam',
      'midazolam',
      'oxazepam',
      'temazepam',
      'triazolam',
      'tiopental',
      'pentobarbital',
      'zolpidem',
      'zopiclona',
      'eszopiclona',
      'zaleplona',
      'clordiazepoxido',
    ],
  },
  // LISTA B2 — Psicotrópicos Anorexígenos
  {
    listCode: 'Lista B2',
    keywords: [
      'sibutramina',
      'anfepramona',
      'femproporex',
      'mazindol',
    ],
  },
  // LISTA C2 — Retinoides
  {
    listCode: 'Lista C2',
    keywords: [
      'isotretinoina',
      'acitretina',
      'adapaleno',
      'tretinoina',
    ],
  },
  // LISTA C3 — Imunossupressores
  {
    listCode: 'Lista C3',
    keywords: [
      'talidomida',
      'lenalidomida',
    ],
  },
  // LISTA C4 — Antirretrovirais
  {
    listCode: 'Lista C4',
    keywords: [
      'dolutegravir',
      'tenofovir',
      'lamivudina',
      'zidovudina',
      'efavirenz',
      'atazanavir',
      'darunavir',
      'ritonavir',
      'lopinavir',
      'nevirapina',
      'abacavir',
      'raltegravir',
      'etravirina',
      'maraviroque',
    ],
  },
  // LISTA C5 — Anabolizantes
  {
    listCode: 'Lista C5',
    keywords: [
      'nandrolona',
      'testosterona',
      'oxandrolona',
      'estanozolol',
      'mesterolona',
      'oximetolona',
    ],
  },
  // LISTA C1 — Outras Substâncias Sujeitas a Controle Especial
  {
    listCode: 'Lista C1',
    keywords: [
      'amitriptilina',
      'nortriptilina',
      'imipramina',
      'clomipramina',
      'maprotilina',
      'fluoxetina',
      'sertralina',
      'paroxetina',
      'citalopram',
      'escitalopram',
      'fluvoxamina',
      'venlafaxina',
      'desvenlafaxina',
      'duloxetina',
      'trazodona',
      'mirtazapina',
      'bupropiona',
      'vortioxetina',
      'agomelatina',
      'carbonato de litio',
      'litio',
      'clorpromazina',
      'levomepromazina',
      'haloperidol',
      'risperidona',
      'quetiapina',
      'olanzapina',
      'aripiprazol',
      'ziprasidona',
      'clozapina',
      'sulpirida',
      'amissulprida',
      'periciazina',
      'zuclopentixol',
      'flufenazina',
      'pimozida',
      'tioridazina',
      'fenitoina',
      'carbamazepina',
      'oxcarbazepina',
      'valproato',
      'acido valproico',
      'divalproato',
      'lamotrigina',
      'topiramato',
      'gabapentina',
      'pregabalina',
      'levetiracetam',
      'vigabatrina',
      'lacosamida',
      'primidona',
      'etossuximida',
      'biperideno',
      'triexifenidil',
      'levodopa',
      'pramipexol',
      'amantadina',
      'selegilina',
      'rasagilina',
      'entacapona',
      'tolcapona',
      'donepezila',
      'rivastigmina',
      'galantamina',
      'memantina',
      'dexmedetomidina',
      'escetamina',
      'cetamina',
      'propofol',
      'etomidato',
      'sevoflurano',
      'isoflurano',
      'desflurano',
      'halotano',
      'enflurano',
      'naloxona',
      'naltrexona',
      'flumazenil',
      'misoprostol',
      'loperamida',
      'celecoxibe',
      'etoricoxibe',
      'parecoxibe',
      'ciclobenzaprina',
      'tetracaina',
      'buspirona',
    ],
  },
];

/**
 * Identifica a lista da Portaria SVS/MS nº 344/98 a partir do nome DCB do medicamento.
 * Retorna `null` caso o princípio ativo não pertença a nenhuma lista mapeada.
 */
export function detectPortaria344ListByDcb(dcbName: string): string | null {
  const norm = normalizeForMatch(dcbName);
  if (!norm) return null;

  // Nirmatrelvir + Ritonavir (antiviral COVID-19) não faz parte da Lista C4 (Portaria 344/98)
  if (norm.includes('nirmatrelvir')) {
    return null;
  }

  for (const rule of SUBSTANCE_LIST_RULES) {
    for (const kw of rule.keywords) {
      const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i');
      if (regex.test(norm)) {
        return rule.listCode;
      }
    }
  }
  return null;
}

/**
 * Resolve se o item é de Controle Especial (Portaria 344/98) e qual a Lista oficial
 * a ser exibida na etiqueta logo após o Código.
 */
export function resolveMedicationControlStatus(
  medication: Pick<MedicationItem, 'dcbName' | 'isControlled' | 'controlledList' | 'itemType'>
): {
  isControlled: boolean;
  listCode: string | null;
} {
  if (medication.itemType === 'Material Hospitalar') {
    return { isControlled: false, listCode: null };
  }

  const explicitList = (medication.controlledList || '').trim();
  const detectedList = detectPortaria344ListByDcb(medication.dcbName);

  if (medication.isControlled) {
    return {
      isControlled: true,
      listCode: explicitList || detectedList || 'Lista C1',
    };
  }

  if (explicitList) {
    return {
      isControlled: true,
      listCode: explicitList,
    };
  }

  return {
    isControlled: false,
    listCode: null,
  };
}
