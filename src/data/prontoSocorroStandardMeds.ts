import { MedicationItem } from '../types/label';

/**
 * Códigos hospitalares (G-HOSP) pertencentes à lista oficial
 * "MEDICAMENTOS PADRÃO DO PRONTO SOCORRO" + inclusões solicitadas:
 *   - Cetorolaco injetável (cód. 1258 — 30 mg/mL)
 *   - Dexametasona 2 mg/mL (cód. 264 — 2 mg/1 mL)
 */
export const PRONTO_SOCORRO_STANDARD_CODES = new Set<string>([
  // INJETÁVEIS (PDF PS + Cetorolaco injetável + Dexametasona 2mg/mL)
  '1053', // Acetilcisteína 300mg/3mL (solução injetável)
  '557',  // Ácido Tranexâmico 250mg/5mL (50mg/mL)
  '91',   // Adenosina 6mg/2mL (3mg/mL)
  '393',  // Água Destilada 10mL (Água para Injetáveis 10mL)
  '268',  // Amiodarona 50mg/mL (150mg/3mL)
  '639',  // Atropina 0,25mg/mL
  '269',  // Atropina 0,50mg/mL
  '93',   // Bicarbonato de Sódio 8,4% 10mL
  '257',  // Bromoprida 10mg/2mL
  '187',  // Cetoprofeno 100mg
  '659',  // Cetoprofeno 50mg/mL 2mL
  '1258', // Cetorolaco Trometamol 30mg/mL — Solução Injetável (inclusão solicitada)
  '98',   // Cloreto de Potássio 19,1% 10mL
  '99',   // Cloreto de Sódio 20% 10mL
  '263',  // Dexametasona 10mg/2,5mL
  '264',  // Dexametasona 2mg/1mL (inclusão solicitada)
  '763',  // Diclofenaco Sódico 75mg/3mL
  '267',  // Dipirona 1g/2mL
  '259',  // Enoxaparina 40mg/0,4mL
  '272',  // Enoxaparina 60mg/0,6mL
  '265',  // Epinefrina 1mg/mL
  '368',  // Escopolamina 20mg/mL
  '270',  // Escopolamina + Dipirona injetável
  '106',  // Fitomenadiona 10mg/mL (Vitamina K1)
  '261',  // Furosemida 20mg/2mL
  '291',  // Glicose 50% 10mL
  '114',  // Heparina Suína 25.000 UI/5mL
  '141',  // Hidrocortisona 100mg
  '447',  // Hidrocortisona 500mg
  '134',  // Lidocaína + Epinefrina 2%
  '135',  // Lidocaína sem Vasoconstritor 2%
  '120',  // Metoclopramida 10mg/2mL
  '289',  // Omeprazol 40mg injetável
  '545',  // Ondansetrona 4mg/2mL
  '129',  // Prometazina 50mg/2mL (25mg/mL)
  '1086', // Sacarato de Hidróxido Férrico 100mg/5mL
  '1061', // Salbutamol 0,5mg/mL injetável
  '746',  // Sulfato de Magnésio 50% 10mL
  '117',  // Tenoxicam 40mg
  '423',  // Terbutalina 0,5mg/mL

  // COMPRIMIDOS / CÁPSULAS
  '7',    // Ácido Acetilsalicílico (AAS) 100mg
  '836',  // Amiodarona 200mg
  '660',  // Atorvastatina 40mg
  '392',  // Bisacodil 5mg
  '16',   // Bromoprida 10mg
  '576',  // Captopril 25mg
  '385',  // Carvedilol 25mg
  '29',   // Cilostazol 50mg
  '957',  // Clopidogrel 75mg
  '46',   // Digoxina 0,25mg
  '5',    // Dipirona 500mg
  '45',   // Enalapril 10mg
  '204',  // Espironolactona 50mg
  '53',   // Furosemida 40mg
  '17',   // Hidralazina 25mg
  '1225', // Ibuprofeno 600mg
  '61',   // Isossorbida 5mg
  '62',   // Loperamida 2mg
  '69',   // Losartana 50mg
  '76',   // Metildopa 500mg
  '431',  // Nifedipino 20mg
  '390',  // Omeprazol 20mg
  '573',  // Ondansetrona 4mg
  '273',  // Paracetamol 500mg
  '1058', // Propatilnitrato 10mg
  '32',   // Propranolol 40mg
  '391',  // Simeticona 40mg

  // SOLUÇÃO ORAL / POMADAS / TÓPICOS / INALATÓRIOS
  '378',  // Acebrofilina 25mg/5mL
  '8',    // Acebrofilina 50mg/5mL
  '1064', // Acetilcisteína 20mg/mL
  '11',   // Ambroxol 15mg/5mL
  '10',   // Ambroxol 30mg/5mL
  '1252', // Beclometasona 200mcg/dose
  '14',   // Bromoprida 4mg/mL
  '1260', // Carmelose Sódica 5mg/mL
  '854',  // Desloratadina 0,5mg/mL
  '78',   // Dexclorfeniramina 2mg/5mL (0,4mg/mL)
  '30',   // Dipirona 500mg/mL
  '454',  // Fleet Enema (Fosfato de Sódio Monobásico + Dibásico)
  '495',  // Hidróxido de Alumínio 6%
  '63',   // Ipratrópio 0,25mg/mL
  '274',  // Lidocaína 2% Geleia Tópica
  '41',   // Óleo Cicatrizante 200mL
  '83',   // Paracetamol 200mg/mL
  '425',  // Salbutamol 100mcg/dose
  '87',   // Simeticona 75mg/mL

  // SOROS
  '795',  // Água Destilada 500mL
  '543',  // Manitol 20%
  '1151', // Ringer Lactato 250mL
  '588',  // Ringer Lactato 500mL
  '396',  // Soro Fisiológico 0,9% 100mL
  '276',  // Soro Fisiológico 0,9% 250mL
  '278',  // Soro Fisiológico 0,9% 500mL
  '794',  // Soro Glicofisiológico 500mL
  '615',  // Soro Glicosado 5% 250mL
  '886',  // Soro Glicosado 5% 500mL

  // ANTIMICROBIANOS
  '212',  // Benzilpenicilina Benzatina 1.200.000 UI
  '211',  // Benzilpenicilina Benzatina 600.000 UI
  '177',  // Colagenase 0,6U/g + Cloranfenicol 1%
  '189',  // Neomicina 5mg + Bacitracina 250UI/g
  '213',  // Sulfadiazina de Prata 1% Pote 400g
  '1046', // Sulfadiazina de Prata 1% Tubo/Bisnaga 30g

  // PSICOTRÓPICOS
  '401',  // Clonazepam 2,5mg/mL Gotas
  '151',  // Clorpromazina 25mg/5mL (5mg/mL)
  '178',  // Diazepam 10mg Comprimido
  '156',  // Diazepam 10mg/2mL (5mg/mL)
  '150',  // Fenitoína 250mg/5mL (50mg/mL)
  '155',  // Fenobarbital 200mg/2mL (100mg/mL)
  '559',  // Haloperidol 5mg/mL
  '207',  // Morfina 10mg/mL
  '1457', // Tramadol 100mg/2mL (50mg/mL)
]);

function normalizeText(value: string): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Verifica se o medicamento pertence à lista padrão do Pronto Socorro (PS),
 * combinando correspondência exata por código G-HOSP e regras por princípio ativo +
 * apresentação para os itens do PDF sem código cadastrado no G-HOSP.
 */
export function isProntoSocorroStandardMedication(med: MedicationItem): boolean {
  if (med.itemType === 'Material Hospitalar') return false;

  const trimmedCode = (med.code || '').trim();
  const originalIdCode = (med.id || '').replace(/^ghosp-/, '').trim();
  if (
    (trimmedCode && PRONTO_SOCORRO_STANDARD_CODES.has(trimmedCode)) ||
    (originalIdCode && PRONTO_SOCORRO_STANDARD_CODES.has(originalIdCode))
  ) {
    return true;
  }

  const dcb = normalizeText(med.dcbName);
  const conc = normalizeText(med.concentration);
  const form = normalizeText(med.pharmaceuticalForm);
  const full = `${dcb} ${conc} ${form}`;

  // Itens do PDF Padrão Pronto Socorro sem código G-HOSP (ou se forem renomeados/recadastrados)
  if (dcb.includes('aminofilina') && /24\s*mg/.test(conc)) return true;
  if (dcb.includes('atenolol') && /\b25\s*mg\b/.test(conc) && form.includes('comprimido')) return true;
  if (dcb.includes('agua boricada')) return true;
  if (dcb.includes('bisacodil') && /\b5\s*mg\b/.test(conc)) return true;
  if (dcb.includes('carvedilol') && /6[.,]25\s*mg/.test(conc)) return true;
  if (dcb.includes('clonidina') && /0[.,]10*0?\s*mg/.test(conc) && form.includes('comprimido')) return true;
  if (dcb.includes('cloreto de sodio') && /0[.,]9%/.test(conc) && /\b10\s*ml\b/.test(conc)) return true;
  if (dcb.includes('saccharomyces boulardii') && /\b200\s*mg\b/.test(conc)) return true;
  if (dcb.includes('salbutamol') && /0[.,]48\s*mg/.test(conc)) return true;
  if (dcb.includes('soro glicofisiologico') && /\b250\s*ml\b/.test(conc)) return true;
  if (
    dcb.includes('solucao de ringer') &&
    !dcb.includes('lactato') &&
    (/\b250\s*ml\b/.test(full) || /\b500\s*ml\b/.test(full))
  ) {
    return true;
  }

  return false;
}
