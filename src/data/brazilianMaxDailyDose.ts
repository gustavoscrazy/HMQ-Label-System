/**
 * Base Clínica de Dose Máxima Diária (Bulário Eletrônico ANVISA / Formulário Terapêutico Nacional)
 * Mapeia os medicamentos hospitalares para suas respectivas doses máximas diárias recomendadas,
 * sem abreviações e com distinção por via de administração ou faixa etária quando aplicável.
 */

interface MaxDailyDoseRule {
  match: RegExp;
  dose: string;
  pediatricDose?: string;
  injectableDose?: string;
  topicalOrLocalDose?: string;
}

const MAX_DAILY_DOSE_RULES: MaxDailyDoseRule[] = [
  // Analgésicos, Antitérmicos e Anti-inflamatórios
  {
    match: /\bdipirona\b/i,
    dose: '4 g ao dia (Adulto)',
    pediatricDose: '2,5 g ao dia conforme peso corporal',
    injectableDose: '5 g ao dia (Adulto)',
  },
  {
    match: /\bparacetamol\s*\+\s*(?:fosfato\s+de\s+)?code[ií]na\b/i,
    dose: '4 g de Paracetamol + 240 mg de Codeína ao dia',
  },
  {
    match: /\bparacetamol\b/i,
    dose: '4 g ao dia (Adulto) ou 75 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bibuprofeno\b/i,
    dose: '2.400 mg ao dia (Adulto) ou 40 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bcetoprofeno\b/i,
    dose: '300 mg ao dia',
  },
  {
    match: /\btrometamol\s+cetorolaco|cetorolaco\b/i,
    dose: '40 mg ao dia (Uso Sublingual/Oral)',
    injectableDose: '90 mg ao dia (Uso Injetável)',
  },
  {
    match: /\bdiclofenaco\s+dietilam[oô]nio\b/i,
    dose: '4 aplicações tópicas ao dia sobre a área afetada',
  },
  {
    match: /\bdiclofenaco\b/i,
    dose: '150 mg ao dia',
  },
  {
    match: /\bnimesulida\b/i,
    dose: '200 mg ao dia',
  },
  {
    match: /\bmeloxicam\b/i,
    dose: '15 mg ao dia',
  },
  {
    match: /\btenoxicam\b/i,
    dose: '20 mg ao dia (até 40 mg ao dia em crise aguda)',
  },
  {
    match: /\b[aá]cido\s+acetilsalic[ií]lico\b/i,
    dose: '300 mg ao dia (Antiagregante) ou 4 g ao dia (Analgésico/Anti-inflamatório)',
  },
  {
    match: /\bcolchicina\b/i,
    dose: '1,8 mg no primeiro dia de crise aguda (manutenção até 1,2 mg ao dia)',
  },

  // Opioides e Anestésicos / Sedativos
  {
    match: /\btramadol\b/i,
    dose: '400 mg ao dia',
  },
  {
    match: /\bmorfina\b/i,
    dose: 'Titulada conforme resposta clínica e controle da dor',
  },
  {
    match: /\bfentanila\b/i,
    dose: 'Titulada conforme porte cirúrgico ou sedoanalgesia em terapia intensiva',
  },
  {
    match: /\bnaloxona\b/i,
    dose: 'Até 10 mg acumulados na reversão aguda de intoxicação opioide',
  },
  {
    match: /\bmidazolam\b/i,
    dose: '15 mg ao dia (Uso Oral) ou titulada conforme sedação (Uso Injetável)',
  },
  {
    match: /\bdiazepam\b/i,
    dose: '40 mg ao dia (Adulto)',
  },
  {
    match: /\bclonazepam\b/i,
    dose: '20 mg ao dia (Adulto)',
  },
  {
    match: /\bflumazenil\b/i,
    dose: '1 mg a 2 mg acumulados na reversão aguda de benzodiazepínicos',
  },
  {
    match: /\bpropofol\b/i,
    dose: '4 mg/kg por hora em infusão contínua de sedação',
  },
  {
    match: /\betomidato\b/i,
    dose: '0,6 mg/kg na indução anestésica',
  },
  {
    match: /\bescetamina\b/i,
    dose: '4,5 mg/kg por via endovenosa ou 13 mg/kg por via intramuscular',
  },
  {
    match: /\bdexmedetomidina\b/i,
    dose: '1,4 mcg/kg por hora em infusão endovenosa contínua',
  },
  {
    match: /\bsevoflurano\b/i,
    dose: 'Titulada conforme concentração alveolar mínima (CAM) anestésica',
  },
  {
    match: /\bbupivaca[ií]na\s*\+\s*glicose\b/i,
    dose: '20 mg (4 mL) por bloqueio raquidiano',
  },
  {
    match: /\bbupivaca[ií]na\b/i,
    dose: '400 mg ao dia (máximo de 2 mg/kg por dose)',
  },
  {
    match: /\bropivaca[ií]na\b/i,
    dose: '675 mg a 800 mg em 24 horas (bloqueio ou infusão peridural)',
  },
  {
    match: /\blidoca[ií]na\s*\+\s*(?:hemitartarato\s+de\s+)?epinefrina\b/i,
    dose: '500 mg de Lidocaína por procedimento (7 mg/kg)',
  },
  {
    match: /\blidoca[ií]na\b/i,
    dose: '300 mg por procedimento (4,5 mg/kg sem vasoconstritor) ou 200 mg ao dia (Spray)',
  },
  {
    match: /\bcisatrac[uú]rio\b/i,
    dose: 'Titulada por monitorização neuromuscular (0,03 mg/kg a 0,15 mg/kg)',
  },
  {
    match: /\brocur[oô]nio\b/i,
    dose: '0,6 mg/kg a 1,2 mg/kg por intubação ou 0,012 mg/kg por minuto em infusão',
  },
  {
    match: /\bsuxamet[oô]nio\b/i,
    dose: '1,5 mg/kg por dose (máximo de 150 mg de dose total)',
  },
  {
    match: /\bsugamadex\b/i,
    dose: '16 mg/kg em dose única para reversão imediata de bloqueio neuromuscular',
  },
  {
    match: /\bdantroleno\b/i,
    dose: '10 mg/kg acumulados no tratamento de hipertermia maligna',
  },
  {
    match: /\bneostigmina\b/i,
    dose: '5 mg acumulados para reversão de bloqueio neuromuscular',
  },

  // Neurológicos e Psiquiátricos
  {
    match: /\bcarbamazepina\b/i,
    dose: '1.600 mg ao dia (Adulto; até 2.000 mg ao dia em casos refratários)',
  },
  {
    match: /\bfenito[ií]na\b/i,
    dose: '600 mg ao dia (Manutenção Oral) ou 20 mg/kg (Dose de Ataque Endovenosa)',
  },
  {
    match: /\bfenobarbital\b/i,
    dose: '300 mg ao dia (Manutenção) ou 20 mg/kg (Crise Convulsiva Aguda)',
  },
  {
    match: /\bvalproato\s+de\s+s[oó]dio\b/i,
    dose: '60 mg/kg ao dia',
  },
  {
    match: /\blevetiracetam\b/i,
    dose: '3.000 mg ao dia (Adulto)',
  },
  {
    match: /\bpregabalina\b/i,
    dose: '600 mg ao dia',
  },
  {
    match: /\blevodopa\s*\+\s*cloridrato\s+de\s+benserazida\b/i,
    dose: '800 mg de Levodopa + 200 mg de Benserazida ao dia',
  },
  {
    match: /\bhaloperidol\b/i,
    dose: '20 mg ao dia',
  },
  {
    match: /\bclorpromazina\b/i,
    dose: '1.000 mg ao dia (ajustada conforme gravidade clínica)',
  },
  {
    match: /\brisperidona\b/i,
    dose: '16 mg ao dia (dose habitual ótima de 4 mg a 6 mg ao dia)',
  },
  {
    match: /\bquetiapina\b/i,
    dose: '800 mg ao dia',
  },
  {
    match: /\bcarbonato\s+de\s+l[ií]tio\b/i,
    dose: '1.800 mg ao dia (monitorado por litemia sérica até 1,2 mEq/L)',
  },
  {
    match: /\bamitriptilina\b/i,
    dose: '150 mg ao dia (Ambulatorial) ou 300 mg ao dia (Hospitalar)',
  },
  {
    match: /\bfluoxetina\b/i,
    dose: '80 mg ao dia',
  },
  {
    match: /\bsertralina\b/i,
    dose: '200 mg ao dia',
  },
  {
    match: /\bduloxetina\b/i,
    dose: '120 mg ao dia',
  },
  {
    match: /\bdesvenlafaxina\b/i,
    dose: '200 mg ao dia',
  },
  {
    match: /\btrazodona\b/i,
    dose: '400 mg ao dia (Ambulatorial) ou 600 mg ao dia (Hospitalar)',
  },
  {
    match: /\bbetaistina\b/i,
    dose: '48 mg ao dia',
  },
  {
    match: /\bflunarizina\b/i,
    dose: '10 mg ao dia',
  },

  // Cardiovasculares, Anti-hipertensivos e Vasoativos
  {
    match: /\banlodipino\b/i,
    dose: '10 mg ao dia',
  },
  {
    match: /\bnifedipino\b/i,
    dose: '60 mg ao dia',
  },
  {
    match: /\blosartana\b/i,
    dose: '100 mg ao dia',
  },
  {
    match: /\bsacubitril\s*\+\s*valsartana\b/i,
    dose: '194 mg de Sacubitril + 206 mg de Valsartana ao dia (200 mg a cada 12 horas)',
  },
  {
    match: /\bcaptopril\b/i,
    dose: '150 mg ao dia (até 450 mg ao dia em insuficiência cardíaca refratária)',
  },
  {
    match: /\benalapril\b/i,
    dose: '40 mg ao dia',
  },
  {
    match: /\batenolol\b/i,
    dose: '100 mg ao dia (até 200 mg ao dia em angina)',
  },
  {
    match: /\bbisoprolol\b/i,
    dose: '10 mg ao dia (Insuficiência Cardíaca) ou 20 mg ao dia (Hipertensão)',
  },
  {
    match: /\bcarvedilol\b/i,
    dose: '50 mg ao dia (até 100 mg ao dia em pacientes acima de 85 kg)',
  },
  {
    match: /\bsuccinato\s+de\s+metoprolol\b/i,
    dose: '200 mg ao dia',
  },
  {
    match: /\btartarato\s+de\s+metoprolol\b/i,
    dose: '15 mg por via endovenosa na fase aguda (manutenção oral até 400 mg ao dia)',
  },
  {
    match: /\bpropranolol\b/i,
    dose: '320 mg ao dia (até 640 mg ao dia em hipertensão grave)',
  },
  {
    match: /\bamiodarona\b/i,
    dose: '1.200 mg ao dia na fase de ataque oral ou 2.200 mg em 24 horas por via endovenosa',
  },
  {
    match: /\badenosi+na\b/i,
    dose: '30 mg por episódio (6 mg inicial, podendo repetir duas doses de 12 mg)',
  },
  {
    match: /\bdigoxina\b/i,
    dose: '0,5 mg ao dia (manutenção habitual de 0,125 mg a 0,25 mg ao dia)',
  },
  {
    match: /\bdeslanos[ií]deo\b/i,
    dose: '1,6 mg em 24 horas na digitalização rápida',
  },
  {
    match: /\bclonidina\b/i,
    dose: '900 mcg ao dia (divididos em até 6 administrações)',
  },
  {
    match: /\bhidralazina\b/i,
    dose: '200 mg ao dia (ou até 40 mg por crise hipertensiva aguda injetável)',
  },
  {
    match: /\bmetildopa\b/i,
    dose: '3 g ao dia',
  },
  {
    match: /\bdinitrato\s+de\s+isossorbida\b/i,
    dose: '30 mg ao dia na profilaxia sublingual de angina (120 mg ao dia por via oral)',
  },
  {
    match: /\bpropatilnitrato\b/i,
    dose: '40 mg ao dia',
  },
  {
    match: /\bnitroglicerina\b/i,
    dose: '200 mcg por minuto em infusão endovenosa contínua titulada por pressão arterial',
  },
  {
    match: /\bnitroprussiato\s+de\s+s[oó]dio\b/i,
    dose: '10 mcg/kg por minuto (por no máximo 10 minutos na taxa máxima)',
  },
  {
    match: /\bfurosemida\b/i,
    dose: '600 mg ao dia (até 1.500 mg ao dia em insuficiência renal grave)',
  },
  {
    match: /\bhidroclorotiazida\b/i,
    dose: '50 mg ao dia (Hipertensão) ou 100 mg ao dia (Edema)',
  },
  {
    match: /\bclortalidona\b/i,
    dose: '50 mg ao dia (Hipertensão) ou 100 mg ao dia (Edema)',
  },
  {
    match: /\bespironolactona\b/i,
    dose: '400 mg ao dia',
  },
  {
    match: /\batorvastatina\b/i,
    dose: '80 mg ao dia',
  },
  {
    match: /\bsinvastatina\b/i,
    dose: '40 mg ao dia',
  },
  {
    match: /\bcilostazol\b/i,
    dose: '200 mg ao dia (100 mg a cada 12 horas)',
  },
  {
    match: /\bdiosmina\s*\+\s*hesperidina\b/i,
    dose: '3.000 mg ao dia (6 comprimidos ao dia na crise hemorroidária aguda)',
  },
  {
    match: /\bepinefrina\b/i,
    dose: 'Titulada conforme protocolo de reanimação cardiopulmonar ou choque anafilático',
  },
  {
    match: /\bnorepinefrina\b/i,
    dose: '3,3 mcg/kg por minuto em infusão endovenosa contínua titulada por PAM',
  },
  {
    match: /\bdobutamina\b/i,
    dose: '20 mcg/kg por minuto (raramente até 40 mcg/kg por minuto) em infusão contínua',
  },
  {
    match: /\bdopamina\b/i,
    dose: '20 mcg/kg por minuto (até 50 mcg/kg por minuto em choque refratário)',
  },
  {
    match: /\bvasopressina\b/i,
    dose: '0,03 U a 0,04 U por minuto em infusão contínua no choque séptico',
  },
  {
    match: /\befedrina\b/i,
    dose: '150 mg em 24 horas',
  },
  {
    match: /\betilefrina\b/i,
    dose: '30 mg ao dia',
  },
  {
    match: /\batropina\b/i,
    dose: '3 mg acumulados em bradicardia sintomática (0,04 mg/kg)',
  },

  // Anticoagulantes, Antiagregantes, Trombolíticos e Hemostáticos
  {
    match: /\bclopidogrel\b/i,
    dose: '75 mg ao dia na manutenção (300 mg a 600 mg em dose de ataque aguda)',
  },
  {
    match: /\brivaroxabana\b/i,
    dose: '20 mg ao dia (30 mg ao dia nos primeiros 21 dias de tromboembolismo agudo)',
  },
  {
    match: /\benoxaparina\b/i,
    dose: '2 mg/kg ao dia (1 mg/kg a cada 12 horas em anticoagulação plena)',
  },
  {
    match: /\bheparina\b/i,
    dose: '40.000 UI ao dia ajustada por TTPa (15.000 UI ao dia em profilaxia)',
  },
  {
    match: /\bprotamina\b/i,
    dose: '50 mg por dose em infusão lenta de 10 minutos (1 mg neutraliza 100 UI de heparina)',
  },
  {
    match: /\balteplase\b/i,
    dose: '100 mg no Infarto Agudo do Miocárdio / TEP ou 90 mg no AVC Isquêmico (0,9 mg/kg)',
  },
  {
    match: /\b[aá]cido\s+tranex[aâ]mico\b/i,
    dose: '4 g ao dia por via oral ou 3 g a 4 g ao dia por via endovenosa',
  },
  {
    match: /\bfitomenadiona\b/i,
    dose: '20 mg a 40 mg ao dia (Adulto) ou 1 mg a 2 mg em dose única (Recém-nascido)',
  },

  // Antimicrobianos, Antivirais, Antifúngicos e Antiparasitários
  {
    match: /\bamoxicilina\s*\+\s*clavulanato\b/i,
    dose: '2.625 mg de Amoxicilina + 375 mg de Clavulanato ao dia (Oral) ou 6 g + 1,2 g ao dia (EV)',
  },
  {
    match: /\bamoxicilina\b/i,
    dose: '3 g ao dia (Adulto) ou 90 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bampicilina\s+s[oó]dica\s*\+\s*sulbactam\b/i,
    dose: '8 g de Ampicilina + 4 g de Sulbactam ao dia (12 g totais ao dia)',
  },
  {
    match: /\bampicilina\b/i,
    dose: '12 g ao dia (Adulto) ou 200 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bbenzilpenicilina\s+benzatina\b/i,
    dose: '2.400.000 UI por aplicação intramuscular',
  },
  {
    match: /\bbenzilpenicilina\s+pot[aá]ssica\b/i,
    dose: '24.000.000 UI ao dia divididos a cada 4 horas',
  },
  {
    match: /\boxacilina\b/i,
    dose: '12 g ao dia (Adulto) ou 200 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bpiperacilina\s+s[oó]dica\s*\+\s*tazobactam\b/i,
    dose: '16 g de Piperacilina + 2 g de Tazobactam ao dia (4,5 g a cada 6 horas)',
  },
  {
    match: /\bcefalexina\b/i,
    dose: '4 g ao dia (Adulto) ou 100 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bcefazolina\b/i,
    dose: '6 g ao dia (até 12 g ao dia em infecções graves com risco de vida)',
  },
  {
    match: /\bceftriaxona\b/i,
    dose: '4 g ao dia (Adulto) ou 100 mg/kg ao dia (Pediátrico, máximo 4 g)',
  },
  {
    match: /\bceftazidima\b.*\bavibactam\b/i,
    dose: '2 g de Ceftazidima + 500 mg de Avibactam a cada 8 horas (ajustar na insuficiência renal)',
  },
  {
    match: /\bcefepima\b/i,
    dose: '6 g ao dia (2 g a cada 8 horas)',
  },
  {
    match: /\bmeropenem\b/i,
    dose: '6 g ao dia (2 g a cada 8 horas em meningite ou infecções graves)',
  },
  {
    match: /\bazitromicina\b/i,
    dose: '500 mg ao dia (1 g em dose única para uretrite/cervicite)',
  },
  {
    match: /\bclaritromicina\b/i,
    dose: '1.000 mg ao dia (500 mg a cada 12 horas)',
  },
  {
    match: /\bciprofloxacino\s*\+\s*dexametasona\b/i,
    dose: '1 a 2 gotas no olho afetado a cada 4 horas',
  },
  {
    match: /\bciprofloxacino\s*\+\s*hidrocortisona\b/i,
    dose: '6 gotas ao dia no ouvido afetado (3 gotas a cada 12 horas)',
  },
  {
    match: /\bciprofloxacino\b/i,
    dose: '1.500 mg ao dia (Uso Oral) ou 1.200 mg ao dia (Uso Endovenoso)',
  },
  {
    match: /\blevofloxacino\b/i,
    dose: '750 mg ao dia (até 1.000 mg ao dia divididos a cada 12 horas em casos selecionados)',
  },
  {
    match: /\bmoxifloxacino\b/i,
    dose: '400 mg ao dia',
  },
  {
    match: /\bclindamicina\b/i,
    dose: '1.800 mg ao dia (Uso Oral) ou 2.700 mg a 4.800 mg ao dia (Uso Injetável)',
  },
  {
    match: /\bvancomicina\b/i,
    dose: '2 g a 4 g ao dia (30 mg/kg a 60 mg/kg ao dia monitorado por vancocinemia)',
  },
  {
    match: /\bteicoplanina\b/i,
    dose: '12 mg/kg a cada 12 horas nas 3 primeiras doses (manutenção de 6 mg/kg a 12 mg/kg ao dia)',
  },
  {
    match: /\bamicacina\b/i,
    dose: '15 mg/kg ao dia (máximo de 1,5 g ao dia)',
  },
  {
    match: /\bgentamicina\b/i,
    dose: '5 mg/kg a 7 mg/kg ao dia',
  },
  {
    match: /\btobramicina\b/i,
    dose: '1 a 2 gotas no olho afetado a cada 2 a 4 horas',
  },
  {
    match: /\bpolimixina\s+b\b/i,
    dose: '25.000 UI/kg ao dia (máximo de 2.000.000 UI ao dia)',
  },
  {
    match: /\bdoxiciclina\b/i,
    dose: '200 mg ao dia',
  },
  {
    match: /\bsulfametoxazol\s*\+\s*trimetoprima\b/i,
    dose: '2.400 mg de Sulfametoxazol + 480 mg de Trimetoprima ao dia (ou 20 mg/kg de Trimetoprima)',
  },
  {
    match: /\bmetronidazol\b/i,
    dose: '4 g ao dia (Sistêmico) ou 1 aplicação vaginal (5 g de gel) ao dia',
  },
  {
    match: /\bsecnidazol\b/i,
    dose: '2.000 mg em dose única diária',
  },
  {
    match: /\bnitazoxanida\b/i,
    dose: '1.000 mg ao dia (500 mg a cada 12 horas) ou 15 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bivermectina\b/i,
    dose: '200 mcg/kg em dose única',
  },
  {
    match: /\bfluconazol\b/i,
    dose: '400 mg ao dia (até 800 mg ao dia em candidemia ou meningite criptocócica)',
  },
  {
    match: /\bcetoconazol\b/i,
    dose: '2 aplicações tópicas ao dia sobre a área afetada',
  },
  {
    match: /\bmicafungina\b/i,
    dose: '150 mg a 200 mg ao dia',
  },
  {
    match: /\banfotericina\s+b\b/i,
    dose: '1,5 mg/kg ao dia (Desoxicolato)',
  },
  {
    match: /\bnistatina\b/i,
    dose: '2.400.000 UI ao dia (600.000 UI quatro vezes ao dia)',
  },
  {
    match: /\baciclovir\b/i,
    dose: '4.000 mg ao dia (800 mg cinco vezes ao dia por via oral)',
  },
  {
    match: /\boseltamivir\b/i,
    dose: '150 mg ao dia (75 mg a cada 12 horas)',
  },
  {
    match: /\bnirmatrelvir\s*\+\s*ritonavir\b/i,
    dose: '600 mg de Nirmatrelvir + 200 mg de Ritonavir ao dia (300 mg + 100 mg a cada 12 horas)',
  },
  {
    match: /\bdolutegravir\b/i,
    dose: '50 mg ao dia (100 mg ao dia se resistência documentada a inibidores de integrase)',
  },
  {
    match: /\btenofovir.*lamivudina\b/i,
    dose: '1 comprimido ao dia (300 mg de Tenofovir + 300 mg de Lamivudina)',
  },
  {
    match: /\bmupirocina\b/i,
    dose: '3 aplicações tópicas ao dia sobre a lesão',
  },
  {
    match: /\brifamicina\b/i,
    dose: '3 a 4 aplicações tópicas em spray ao dia',
  },
  {
    match: /\bsulfadiazina\s+de\s+prata\b/i,
    dose: '1 a 2 aplicações tópicas ao dia (camada de 1 mm a 3 mm)',
  },
  {
    match: /\bneomicina\s*\+\s*bacitracina\b/i,
    dose: '2 a 5 aplicações tópicas ao dia',
  },
  {
    match: /\bcolagenase\s*\+\s*cloranfenicol\b/i,
    dose: '1 a 2 aplicações tópicas ao dia (camada de 2 mm)',
  },
  {
    match: /\bpermetrina\b/i,
    dose: '1 aplicação tópica única (podendo repetir após 7 a 14 dias)',
  },

  // Gastrointestinais e Antieméticos
  {
    match: /\bomeprazol\b/i,
    dose: '80 mg ao dia (até 120 mg ao dia na Síndrome de Zollinger-Ellison)',
  },
  {
    match: /\bcimetidina\b/i,
    dose: '2.400 mg ao dia',
  },
  {
    match: /\bhidr[oó]xido\s+de\s+alum[ií]nio\b/i,
    dose: '60 mL a 90 mL ao dia (10 mL a 15 mL até 6 vezes ao dia)',
  },
  {
    match: /\bondansetrona\b/i,
    dose: '24 mg ao dia (Uso Oral) ou 32 mg ao dia (Uso Endovenoso, máximo 16 mg por dose)',
  },
  {
    match: /\bmetoclopramida\b/i,
    dose: '30 mg ao dia (ou 0,5 mg/kg ao dia)',
  },
  {
    match: /\bbromoprida\b/i,
    dose: '60 mg ao dia (Oral) ou 20 mg ao dia (Injetável)',
  },
  {
    match: /\bdomperidona\b/i,
    dose: '30 mg ao dia (Adulto) ou 0,75 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bdimenidrinato\s*\+\s*piridoxina\s*\+\s*glicose\s*\+\s*frutose\b/i,
    dose: '120 mg de Dimenidrinato ao dia (4 ampolas de 10 mL em 24 horas)',
  },
  {
    match: /\bdimenidrinato\s*\+\s*cloridrato\s+de\s+piridoxina\b/i,
    dose: '400 mg de Dimenidrinato ao dia (Adulto) ou 5 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bescopolamina\s*\+\s*dipirona\b/i,
    dose: '80 mg de Escopolamina + 2.000 mg de Dipirona ao dia (8 comprimidos ao dia)',
  },
  {
    match: /\bescopolamina\b/i,
    dose: '100 mg ao dia',
  },
  {
    match: /\bsimeticona\b/i,
    dose: '500 mg ao dia',
  },
  {
    match: /\btrimebutina\b/i,
    dose: '600 mg ao dia (200 mg três vezes ao dia)',
  },
  {
    match: /\bloperamida\b/i,
    dose: '16 mg ao dia',
  },
  {
    match: /\bracecadotrila\b/i,
    dose: '300 mg ao dia (Adulto, 100 mg três vezes ao dia) ou 6 mg/kg ao dia (Pediátrico)',
  },
  {
    match: /\bsaccharomyces\s+boulardii\b/i,
    dose: '400 mg a 800 mg ao dia (200 mg a cada 12 horas ou 8 horas)',
  },
  {
    match: /\blactulose\b/i,
    dose: '60 mL ao dia (Constipação) ou até 150 mL ao dia (Encefalopatia Hepática)',
  },
  {
    match: /\b[oó]leo\s+mineral\b/i,
    dose: '45 mL ao dia',
  },
  {
    match: /\bglicerina\b/i,
    dose: '1 aplicação retal ao dia (clister)',
  },
  {
    match: /\bsorbitol\s*\+\s*laurilsulfato\b/i,
    dose: '1 bisnaga por via retal ao dia',
  },
  {
    match: /\bfosfato\s+de\s+s[oó]dio\s+monob[aá]sico\b/i,
    dose: '1 frasco (130 mL) por via retal ao dia',
  },
  {
    match: /\bcarv[aã]o\s+vegetal\s+ativado\b/i,
    dose: '50 g a 100 g em dose única (ou 25 g a cada 4 horas em doses múltiplas)',
  },

  // Respiratórios, Antialérgicos e Corticosteroides
  {
    match: /\bacebrofilina\b/i,
    dose: '200 mg ao dia (Adulto) ou 100 mg ao dia (Pediátrico)',
  },
  {
    match: /\bacetilciste[ií]na\b/i,
    dose: '600 mg ao dia (Mucolítico) ou conforme protocolo de intoxicação por Paracetamol',
  },
  {
    match: /\bambroxol\b/i,
    dose: '120 mg ao dia (Adulto) ou 45 mg ao dia (Pediátrico)',
  },
  {
    match: /\bbromexina\b/i,
    dose: '48 mg ao dia (Adulto) ou 12 mg a 24 mg ao dia (Pediátrico)',
  },
  {
    match: /\bsalbutamol\b/i,
    dose: '20 mg ao dia (Oral/Injetável) ou 800 mcg ao dia (Inalatório)',
  },
  {
    match: /\bterbutalina\b/i,
    dose: '2 mg ao dia por via subcutânea (0,5 mg até 4 vezes ao dia)',
  },
  {
    match: /\bipratr[oó]pio\b/i,
    dose: '2 mg ao dia em nebulização (0,5 mg até 4 vezes ao dia)',
  },
  {
    match: /\bbeclometasona\b/i,
    dose: '1.000 mcg ao dia (Adulto) ou 400 mcg ao dia (Pediátrico)',
  },
  {
    match: /\bformoterol\s*\+\s*budesonida\b/i,
    dose: '48 mcg de Formoterol + 1.600 mcg de Budesonida ao dia',
  },
  {
    match: /\bmontelucaste\b/i,
    dose: '10 mg ao dia (Adulto) ou 4 mg a 5 mg ao dia (Pediátrico)',
  },
  {
    match: /\balfaporactanto\b/i,
    dose: '300 mg/kg acumulados por via endotraqueal (200 mg/kg inicial + até 2 doses de 100 mg/kg)',
  },
  {
    match: /\bloratadina\b/i,
    dose: '10 mg ao dia',
  },
  {
    match: /\bdesloratadina\b/i,
    dose: '5 mg ao dia (Adulto) ou 1,25 mg a 2,5 mg ao dia (Pediátrico)',
  },
  {
    match: /\bdexclorfeniramina\b/i,
    dose: '12 mg ao dia (Adulto) ou 6 mg ao dia (Pediátrico)',
  },
  {
    match: /\bprometazina\b/i,
    dose: '150 mg ao dia',
  },
  {
    match: /\bdexametasona\b/i,
    dose: '20 mg ao dia (até 40 mg ao dia em edema cerebral ou choque grave)',
  },
  {
    match: /\bprednisona\b/i,
    dose: '80 mg ao dia (ou até 2 mg/kg ao dia)',
  },
  {
    match: /\bprednisolona\b/i,
    dose: '80 mg ao dia (Adulto) ou 2 mg/kg ao dia (Pediátrico, máximo 60 mg)',
  },
  {
    match: /\bsuccinato\s+s[oó]dico\s+de\s+hidrocortisona\b/i,
    dose: '500 mg a 2.000 mg ao dia conforme gravidade clínica',
  },
  {
    match: /\bsuccinato\s+s[oó]dico\s+de\s+metilprednisolona\b/i,
    dose: '1.000 mg ao dia em pulsoterapia (ou 30 mg/kg em situações críticas)',
  },

  // Endócrinos, Metabólicos, Obstétricos e Urológicos
  {
    match: /\binsulina\b/i,
    dose: 'Individualizada conforme glicemia capilar e prescrição médica',
  },
  {
    match: /\bdapagliflozina\b/i,
    dose: '10 mg ao dia',
  },
  {
    match: /\blevotiroxina\b/i,
    dose: '200 mcg a 300 mcg ao dia (ajustada conforme TSH e T4 livre)',
  },
  {
    match: /\bocitocina\b/i,
    dose: '20 mUI por minuto na indução do parto ou 40 UI na prevenção de hemorragia pós-parto',
  },
  {
    match: /\bmetilergometrina\b/i,
    dose: '0,6 mg a 0,8 mg ao dia (0,2 mg até 4 vezes ao dia)',
  },
  {
    match: /\bmisoprostol\b/i,
    dose: '100 mcg a 200 mcg na indução do parto ou até 800 mcg no pós-parto/esvaziamento uterino',
  },
  {
    match: /\bisoxsuprina\b/i,
    dose: '80 mg ao dia (Oral) ou 40 mg ao dia (Injetável)',
  },
  {
    match: /\bprogesterona\b/i,
    dose: '400 mg ao dia',
  },
  {
    match: /\btansulosina\b/i,
    dose: '0,4 mg ao dia (até 0,8 mg ao dia)',
  },
  {
    match: /\balopurinol\b/i,
    dose: '800 mg ao dia (dose usual 100 mg a 300 mg ao dia)',
  },

  // Vitaminas, Antianêmicos, Eletrólitos e Soluções
  {
    match: /\b[aá]cido\s+asc[oó]rbico\b/i,
    dose: '1.000 mg ao dia',
  },
  {
    match: /\bcomplexo\s+de\s+vitaminas\s+b\b/i,
    dose: '1 a 2 ampolas (2 mL a 4 mL) ao dia',
  },
  {
    match: /\btiamina\s*\+\s*piridoxina\s*\+\s*cianocobalamina\b/i,
    dose: '1 ampola (2 mL) ao dia',
  },
  {
    match: /\btiamina\b/i,
    dose: '300 mg ao dia (até 1.500 mg ao dia na Encefalopatia de Wernicke)',
  },
  {
    match: /\bferripolimaltose\b/i,
    dose: '200 mg a 300 mg de Ferro Elementar ao dia (2 a 3 comprimidos ao dia)',
  },
  {
    match: /\bsacarato\s+de\s+hidr[oó]xido\s+f[eé]rrico\b/i,
    dose: '200 mg de Ferro Elementar (2 ampolas de 5 mL) por sessão (máximo 3 vezes por semana)',
  },
  {
    match: /\balfaepoetina\b/i,
    dose: '300 UI/kg por semana divididas em 3 aplicações',
  },
  {
    match: /\bimunoglobulina\s+humana\s+anti-d\b/i,
    dose: '300 mcg (1.500 UI) por aplicação intramuscular (dose adicional se hemorragia volumosa)',
  },
  {
    match: /\bimunoglobulina\s+humana\b/i,
    dose: 'Individualizada conforme peso corporal e indicação clínica (geralmente 0,4 g/kg a 2 g/kg por ciclo)',
  },
  {
    match: /\balbumina\s+humana\b/i,
    dose: '2 g/kg ao dia (ajustada conforme pressão oncótica e volemia)',
  },
  {
    match: /\bbicarbonato\s+de\s+s[oó]dio\b/i,
    dose: 'Titulada conforme déficit de base na gasometria arterial (até 5 mEq/kg)',
  },
  {
    match: /\bcloreto\s+de\s+pot[aá]ssio\b/i,
    dose: '200 mEq a 400 mEq ao dia diluído em infusão lenta (máximo 10 mEq a 20 mEq por hora)',
  },
  {
    match: /\bcloreto\s+de\s+s[oó]dio\b/i,
    dose: 'Titulada conforme natremia sérica e balanço hidroeletrolítico',
  },
  {
    match: /\bgliconato\s+de\s+c[aá]lcio\b/i,
    dose: '15 g (150 mL da solução a 10%) ao dia monitorado por calcemia sérica',
  },
  {
    match: /\bsulfato\s+de\s+magn[eé]sio\b/i,
    dose: '30 g a 40 g em 24 horas no protocolo de eclâmpsia (monitorando reflexos e diurese)',
  },
  {
    match: /\bglicose\s*\(soro\s+glicosado\)/i,
    dose: 'Conforme balanço hídrico e taxa máxima de oxidação de glicose (até 5 mg/kg/min)',
  },
  {
    match: /\bglicose\b/i,
    dose: '50 mL a 100 mL de solução a 50% por episódio de hipoglicemia aguda',
  },
  {
    match: /\bmanitol\b/i,
    dose: '2 g/kg ao dia (10 mL/kg da solução a 20% em 24 horas)',
  },
  {
    match: /\bsais\s+para\s+reidrata[cç][aã]o\s+oral\b/i,
    dose: 'Conforme perdas hidroeletrolíticas (50 mL/kg a 100 mL/kg em 4 a 6 horas)',
  },
  {
    match: /\bsoro\s+fisiol[oó]gico|soro\s+glicofisiol[oó]gico|lactato\s+de\s+soro\s+ringer|solu[cç][aã]o\s+de\s+ringer(?:\s+lacta[dt]o)?\b/i,
    dose: 'Individualizada conforme reposição volêmica e balanço hidroeletrolítico',
  },
  {
    match: /\b[aá]gua\s+destilada\b/i,
    dose: 'Conforme volume exigido para reconstituição ou diluição do medicamento',
  },

  // Oftálmicos, Tópicos, Antissépticos e Fórmulas Nutricionais
  {
    match: /\bcarmelose\b/i,
    dose: '1 a 2 gotas no olho afetado quantas vezes forem necessárias ao dia',
  },
  {
    match: /\bdexpantenol\b/i,
    dose: '1 a 3 aplicações tópicas ao dia sobre a área afetada',
  },
  {
    match: /\bpasta\s+d['’]?[aá]gua\b/i,
    dose: '2 a 3 aplicações tópicas ao dia sobre a área afetada',
  },
  {
    match: /\benxaguante\s+bucal\s+de\s+clorexidina\b/i,
    dose: '30 mL ao dia (bochecho de 15 mL a cada 12 horas)',
  },
  {
    match: /\bclorexidina\b/i,
    dose: 'Uso antisséptico externo conforme protocolo de higienização e preparo da pele',
  },
  {
    match: /\bpermanganato\s+de\s+pot[aá]ssio\b/i,
    dose: '1 a 2 banhos ou compressas externas ao dia (diluído 1:10.000 a 1:40.000)',
  },
  {
    match: /\bf[oó]rmula\s+(?:infantil|nutricional\s+infantil)\b/i,
    dose: '150 mL/kg a 180 mL/kg ao dia conforme faixa etária e prescrição nutricional',
  },
];

/**
 * Resolve a Dose Máxima Diária para um medicamento com base no seu Princípio Ativo (DCB),
 * Forma Farmacêutica, Via de Administração e Público-Alvo.
 */
export function resolveMaxDailyDose(
  dcbName: string,
  route?: string,
  targetAudience?: string,
  itemType?: 'Medicamento' | 'Material Hospitalar'
): string {
  if (itemType === 'Material Hospitalar') {
    return '';
  }

  const normalizedDcb = (dcbName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  if (!normalizedDcb) {
    return 'Conforme prescrição médica';
  }

  const routeLower = (route || '').toLowerCase();
  const audienceLower = (targetAudience || '').toLowerCase();
  const isPediatricOnly =
    audienceLower.includes('pediátrico') && !audienceLower.includes('adulto');
  const isInjectable =
    routeLower.includes('endovenoso') ||
    routeLower.includes('intramuscular') ||
    routeLower.includes('subcutâneo');

  for (const rule of MAX_DAILY_DOSE_RULES) {
    if (rule.match.test(dcbName) || rule.match.test(normalizedDcb)) {
      if (isPediatricOnly && rule.pediatricDose) {
        return rule.pediatricDose;
      }
      if (isInjectable && rule.injectableDose) {
        return rule.injectableDose;
      }
      return rule.dose;
    }
  }

  return 'Conforme prescrição médica';
}
