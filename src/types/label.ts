export type LabelCategory =
  | 'fracionamento'
  | 'bin'
  | 'bin_azul'
  | 'bin_preto'
  | 'kanban';

export type WorkspaceCategoryTab =
  | 'fracionamento'
  | 'bins_medicamentos'
  | 'bins_materiais_azul'
  | 'bins_materiais_preto';

export type FractionationColorScheme =
  | 'auto'
  | 'verde_comum'
  | 'laranja_antimicrobiano'
  | 'azul_psicotropico'
  | 'vermelho_mav'
  | 'ciano_termolabil'
  | 'ambar_fotossensivel'
  | 'roxo_especial';

export type BinColorTheme = 'clinical_auto' | 'cesto_azul' | 'bin_preto';

export type BinTemplateId =
  | 'frac_padrao'
  | 'frac_antimicrobiano'
  | 'frac_portaria344'
  | 'frac_liquido'
  | 'frac_ampola'
  | 'bin_med_70x20'
  | 'bin_med_70x20_comum'
  | 'bin_med_70x20_antimicrobiano'
  | 'bin_med_70x20_psicotropico'
  | 'bin_med_70x20_mav'
  | 'bin_azul_pequeno'
  | 'bin_azul_medio'
  | 'bin_azul_grande'
  | 'bin_azul_kanban'
  | 'bin_preto_pequeno'
  | 'bin_preto_medio'
  | 'bin_preto_grande'
  | 'bin_preto_kanban'
  | 'custom';

export interface LabelTemplateSpec {
  id: BinTemplateId;
  name: string;
  shortName: string;
  category: LabelCategory;
  tabGroup: WorkspaceCategoryTab;
  widthMm: number;
  heightMm: number;
  binSizeReference: string;
  description: string;
  recommendedPrinter: string;
  columnsOnA4: number;
  defaultColorScheme?: FractionationColorScheme;
  binColorTheme?: BinColorTheme;
}

export interface MergedMaterialEntry {
  id: string;
  code: string;
  dcbName: string;
  concentration: string;
  therapeuticClass: string;
}

export interface MedicationLotOption {
  batch: string;
  expirationDate: string; // YYYY-MM-DD
  manufacturer: string;
}

export interface MedicationItem {
  id: string;
  _row?: number; // Linha correspondente na planilha do Google Sheets
  tabCategory?: WorkspaceCategoryTab; // Aba a que pertence (Fracionamento, Bins de Medicamentos, Bins de Materiais Azul, Bins de Materiais Preto)
  itemType?: 'Medicamento' | 'Material Hospitalar'; // Tipo de registro no banco de dados
  code: string; // Código Hospitalar (MV / Tasy / SAP / G-HOSP)
  ean: string; // GTIN / EAN-13
  dcbName: string; // Denominação Comum Brasileira / Descrição do Material
  tallManName: string; // Grafia Tall Man Lettering (ISMP Brasil)
  commercialName: string;
  concentration: string; // Dose / Concentração / Calibre / Medida
  isCustomConcentration?: boolean; // Quando true, exibe a dose exatamente como editada (sem adicionar dose por mL)
  therapeuticClass: string; // Classe Terapêutica / Grupo de Material
  pharmaceuticalForm: string; // Forma Farmacêutica / Apresentação
  route: string; // Tipo de Uso (ex: Uso Oral, Uso Vaginal, Uso Sublingual, Uso Endovenoso, Estéril)
  targetAudience: string; // Uso Adulto, Uso Pediátrico, Uso Adulto e Pediátrico
  maxDailyDose?: string; // Dose máxima diária recomendada (ANVISA / FTN)
  manufacturer: string;
  batch: string; // Lote
  expirationDate: string; // Validade (YYYY-MM-DD)
  fractionationDate: string; // Data do Fracionamento (YYYY-MM-DD)
  beyondUseDate: string; // Validade após fracionamento
  fractionatedBy: string; // Responsável pelo Fracionamento
  pharmacistName: string;
  pharmacistCrf: string;
  // Cor específica da etiqueta de fracionamento (opcional, se não for 'auto')
  fractionationColor?: FractionationColorScheme;
  // Endereçamento Logístico & Bin
  sector: string;
  aisle: string;
  shelf: string;
  binPosition: string;
  // Parâmetros Kanban / Estoque
  stockMin: number;
  stockMax: number;
  reorderPoint: number;
  abcCurve: 'A' | 'B' | 'C';
  xyzCurve: 'X' | 'Y' | 'Z';
  kanbanBinNumber: 1 | 2;
  // Fracionamento Líquido / Diluição
  volumeMl?: string;
  storageNotes?: string;
  // Lotes disponíveis em estoque (G-HOSP) para autocompletar lote e validade
  knownLots?: MedicationLotOption[];
  // Segurança Clínica & Alertas (ISMP / ANVISA)
  isHighAlert: boolean; // MAV - Medicamento de Alta Vigilância
  isControlled: boolean; // Portaria 344/98
  controlledList?: string; // Lista da Portaria SVS/MS nº 344/98 (ex: Lista A1, Lista A2, Lista B1, Lista C1, Lista C4)
  isThermolabile: boolean; // Termolábil 2°C a 8°C
  isPhotosensitive: boolean; // Fotossensível
  isLasa: boolean; // Look-Alike Sound-Alike (Grafia/Som Semelhante)
  isFallRisk: boolean; // Risco de Queda
  isAntimicrobial: boolean; // Antimicrobiano
  // Materiais adicionais mesclados na mesma etiqueta de bin
  mergedMaterials?: MergedMaterialEntry[];
  _rawSheetData?: Record<string, unknown>; // Preserva colunas originais da planilha
}

export interface LabelRenderConfig {
  templateId: BinTemplateId;
  customWidthMm: number;
  customHeightMm: number;
  barcodeType: 'datamatrix' | 'code128' | 'both' | 'none';
  useTallMan: boolean;
  showBorderCutlines: boolean;
  showColorHeaderStripe: boolean;
  showKanbanMetrics: boolean;
  showPharmacistSignature: boolean;
  fractionationColorScheme: FractionationColorScheme;
  binColorTheme: BinColorTheme;
  fontScale: 'compact' | 'normal' | 'large';
  printMediaMode: 'thermal_roll' | 'a4_sheet';
  sheetGapMm: number;
  sheetMarginMm: number;
}

export interface PrintQueueItem {
  id: string;
  medication: MedicationItem;
  templateId: BinTemplateId;
  customWidthMm: number;
  customHeightMm: number;
  quantity: number;
  generateKanbanPair: boolean; // Se verdadeiro, imprime etiqueta Bin 1 (Consumo) + Bin 2 (Reserva/Reposição)
}
