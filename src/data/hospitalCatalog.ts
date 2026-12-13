import {
  FractionationColorScheme,
  LabelTemplateSpec,
  MedicationItem,
  WorkspaceCategoryTab,
} from '../types/label';
import { GHOSP_MEDICATIONS_CATALOG } from './ghospCatalogData';

export interface WorkspaceTabMeta {
  id: WorkspaceCategoryTab;
  title: string;
  shortTitle: string;
  subtitle: string;
  defaultTemplateId: LabelTemplateSpec['id'];
  badgeBgClass: string;
  badgeTextClass: string;
  dotColorHex: string;
}

export const WORKSPACE_CATEGORY_TABS: WorkspaceTabMeta[] = [
  {
    id: 'fracionamento',
    title: 'Fracionamento',
    shortTitle: 'Fracionamento',
    subtitle:
      'Etiquetas 5,6 × 5,6 cm multicor: Verde Escuro (Comuns), Amarelo (Antimicrobianos), Azul Escuro (Psicotrópicos) e Vermelho (Alta Vigilância — MAV).',
    defaultTemplateId: 'frac_padrao',
    badgeBgClass: 'bg-emerald-50 border-emerald-300',
    badgeTextClass: 'text-emerald-900',
    dotColorHex: '#15803D',
  },
  {
    id: 'bins_medicamentos',
    title: 'Bins de Medicamentos',
    shortTitle: 'Bins de Medicamentos',
    subtitle:
      'Etiquetas 7 × 2 cm (2 cm altura × 7 cm largura) com forma farmacêutica centralizada na faixa colorida, medicamento e dose.',
    defaultTemplateId: 'bin_med_70x20',
    badgeBgClass: 'bg-amber-50 border-amber-300',
    badgeTextClass: 'text-amber-900',
    dotColorHex: '#D97706',
  },
  {
    id: 'bins_materiais_azul',
    title: 'Bins de Materiais (Azul)',
    shortTitle: 'Bins de Materiais (Azul)',
    subtitle:
      'Todos os materiais hospitalares do Hospital Municipal de Quirinópolis — etiquetas 7,4 × 2,5 cm (74 × 25 mm) para bins azuis no mesmo modelo dos bins de medicamentos.',
    defaultTemplateId: 'bin_azul_medio',
    badgeBgClass: 'bg-blue-50 border-blue-300',
    badgeTextClass: 'text-blue-900',
    dotColorHex: '#1D4ED8',
  },
  {
    id: 'bins_materiais_preto',
    title: 'Bins de Materiais (Preto)',
    shortTitle: 'Bins de Materiais (Preto)',
    subtitle:
      'Mesmos materiais hospitalares compartilhados — etiquetas 11,1 × 2,5 cm (111 × 25 mm) para bins pretos no mesmo modelo dos bins de medicamentos.',
    defaultTemplateId: 'bin_preto_medio',
    badgeBgClass: 'bg-slate-100 border-slate-400',
    badgeTextClass: 'text-slate-900',
    dotColorHex: '#0F172A',
  },
];

export interface FractionationPaletteSpec {
  id: Exclude<FractionationColorScheme, 'auto'>;
  name: string;
  shortLabel: string;
  categoryBannerText: string;
  headerBgHex: string;
  headerTextHex?: string;
  borderHex: string;
  softBgHex: string;
  badgeTextHex: string;
}

export const FRACTIONATION_COLOR_PALETTES: Record<
  Exclude<FractionationColorScheme, 'auto'>,
  FractionationPaletteSpec
> = {
  verde_comum: {
    id: 'verde_comum',
    name: 'Verde Escuro — Comprimidos Comuns',
    shortLabel: 'Comum',
    categoryBannerText: 'COMUM',
    headerBgHex: '#15803D',
    borderHex: '#166534',
    softBgHex: '#F0FDF4',
    badgeTextHex: '#166534',
  },
  laranja_antimicrobiano: {
    id: 'laranja_antimicrobiano',
    name: 'Amarelo — Antimicrobianos',
    shortLabel: 'Antimicrobiano',
    categoryBannerText: 'ANTIMICROBIANO',
    headerBgHex: '#FACC15',
    headerTextHex: '#0F172A',
    borderHex: '#CA8A04',
    softBgHex: '#FEFCE8',
    badgeTextHex: '#854D0E',
  },
  azul_psicotropico: {
    id: 'azul_psicotropico',
    name: 'Azul Escuro — Psicotrópicos (Port. 344)',
    shortLabel: 'Psicotrópico',
    categoryBannerText: 'PSICOTRÓPICO',
    headerBgHex: '#1E3A8A',
    borderHex: '#1E40AF',
    softBgHex: '#EFF6FF',
    badgeTextHex: '#1E3A8A',
  },
  vermelho_mav: {
    id: 'vermelho_mav',
    name: 'Vermelho — Alta Vigilância (MAV)',
    shortLabel: 'Alta Vigilância',
    categoryBannerText: 'ALTA VIGILÂNCIA',
    headerBgHex: '#B91C1C',
    borderHex: '#991B1B',
    softBgHex: '#FEF2F2',
    badgeTextHex: '#991B1B',
  },
  ciano_termolabil: {
    id: 'ciano_termolabil',
    name: 'Azul-Ciano — Termolábeis (2°C a 8°C)',
    shortLabel: 'Termolábil',
    categoryBannerText: 'TERMOLÁBIL',
    headerBgHex: '#0284C7',
    borderHex: '#0369A1',
    softBgHex: '#F0F9FF',
    badgeTextHex: '#075985',
  },
  ambar_fotossensivel: {
    id: 'ambar_fotossensivel',
    name: 'Âmbar — Fotossensíveis / Líquidos Orais',
    shortLabel: 'Fotossensível',
    categoryBannerText: 'FOTOSSENSÍVEL',
    headerBgHex: '#D97706',
    borderHex: '#B45309',
    softBgHex: '#FFFBEB',
    badgeTextHex: '#92400E',
  },
  roxo_especial: {
    id: 'roxo_especial',
    name: 'Roxo — Uso Especial / Quimioterápico',
    shortLabel: 'Especial',
    categoryBannerText: 'ESPECIAL',
    headerBgHex: '#6D28D9',
    borderHex: '#5B21B6',
    softBgHex: '#F5F3FF',
    badgeTextHex: '#5B21B6',
  },
};

export function resolveFractionationPalette(
  med: MedicationItem,
  configScheme: FractionationColorScheme,
  templateId: string
): FractionationPaletteSpec {
  const normDcb = (med.dcbName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  const isMisoprostol = normDcb.includes('misoprostol');
  const isLoperamida = normDcb.includes('loperamida');

  let basePalette: FractionationPaletteSpec;

  if (configScheme !== 'auto') {
    basePalette = FRACTIONATION_COLOR_PALETTES[configScheme];
  } else if (isMisoprostol) {
    basePalette = FRACTIONATION_COLOR_PALETTES.vermelho_mav;
  } else if (isLoperamida) {
    basePalette = FRACTIONATION_COLOR_PALETTES.verde_comum;
  } else if (med.fractionationColor && med.fractionationColor !== 'auto') {
    basePalette = FRACTIONATION_COLOR_PALETTES[med.fractionationColor];
  } else if (
    templateId === 'frac_antimicrobiano' ||
    templateId === 'bin_med_70x20_antimicrobiano'
  ) {
    basePalette = FRACTIONATION_COLOR_PALETTES.laranja_antimicrobiano;
  } else if (
    templateId === 'frac_portaria344' ||
    templateId === 'bin_med_70x20_psicotropico'
  ) {
    basePalette = FRACTIONATION_COLOR_PALETTES.azul_psicotropico;
  } else if (templateId === 'bin_med_70x20_comum') {
    basePalette = FRACTIONATION_COLOR_PALETTES.verde_comum;
  } else if (templateId === 'bin_med_70x20_mav') {
    basePalette = FRACTIONATION_COLOR_PALETTES.vermelho_mav;
  } else if (med.isAntimicrobial) {
    basePalette = FRACTIONATION_COLOR_PALETTES.laranja_antimicrobiano;
  } else if (med.isControlled) {
    basePalette = FRACTIONATION_COLOR_PALETTES.azul_psicotropico;
  } else if (med.isHighAlert) {
    basePalette = FRACTIONATION_COLOR_PALETTES.vermelho_mav;
  } else if (med.isThermolabile) {
    basePalette = FRACTIONATION_COLOR_PALETTES.ciano_termolabil;
  } else {
    basePalette = FRACTIONATION_COLOR_PALETTES.verde_comum;
  }

  // Todas as etiquetas de medicamentos de Alta Vigilância (MAV) são vermelhas.
  // Em psicotrópicos de alta vigilância (exceto Misoprostol, cuja categoria é ALTA VIGILÂNCIA),
  // mantém o cabeçalho de psicotrópico mas com a etiqueta toda vermelha.
  if (med.isHighAlert) {
    const isHighAlertPsychotropic =
      !isMisoprostol &&
      !isLoperamida &&
      (basePalette.id === 'azul_psicotropico' || Boolean(med.isControlled));
    return {
      ...FRACTIONATION_COLOR_PALETTES.vermelho_mav,
      categoryBannerText: isHighAlertPsychotropic
        ? FRACTIONATION_COLOR_PALETTES.azul_psicotropico.categoryBannerText
        : FRACTIONATION_COLOR_PALETTES.vermelho_mav.categoryBannerText,
    };
  }

  return basePalette;
}

export const LABEL_TEMPLATES: LabelTemplateSpec[] = [
  // =========================================================================
  // ABA 1: FRACIONAMENTO (5,6 × 5,6 cm — 56 × 56 mm)
  // =========================================================================
  {
    id: 'frac_padrao',
    name: 'Fracionamento 5,6×5,6 cm — Comprimidos Comuns (Verde Escuro)',
    shortName: 'Fracion. Comum 5,6×5,6cm',
    category: 'fracionamento',
    tabGroup: 'fracionamento',
    widthMm: 56,
    heightMm: 56,
    binSizeReference: 'Etiqueta 5,6 × 5,6 cm (56 × 56 mm) · Verde Escuro',
    description:
      'Etiqueta quadrada 5,6×5,6 cm na cor Verde Escuro para comprimidos comuns e sólidos orais fracionados (RDC 67/2007).',
    recommendedPrinter: 'Rolo Térmico 56×56 mm ou Folha A4 (3 col.)',
    columnsOnA4: 3,
    defaultColorScheme: 'verde_comum',
  },
  {
    id: 'frac_antimicrobiano',
    name: 'Fracionamento 5,6×5,6 cm — Antimicrobianos (Amarelo)',
    shortName: 'Fracion. Antimicrob. 5,6×5,6cm',
    category: 'fracionamento',
    tabGroup: 'fracionamento',
    widthMm: 56,
    heightMm: 56,
    binSizeReference: 'Etiqueta 5,6 × 5,6 cm (56 × 56 mm) · Amarelo',
    description:
      'Etiqueta quadrada 5,6×5,6 cm na cor Amarela para identificação imediata de antimicrobianos sob auditoria CCIH.',
    recommendedPrinter: 'Rolo Térmico 56×56 mm ou Folha A4 (3 col.)',
    columnsOnA4: 3,
    defaultColorScheme: 'laranja_antimicrobiano',
  },
  {
    id: 'frac_portaria344',
    name: 'Fracionamento 5,6×5,6 cm — Psicotrópicos / Port. 344 (Azul Escuro)',
    shortName: 'Fracion. Psicotróp. 5,6×5,6cm',
    category: 'fracionamento',
    tabGroup: 'fracionamento',
    widthMm: 56,
    heightMm: 56,
    binSizeReference: 'Etiqueta 5,6 × 5,6 cm (56 × 56 mm) · Azul Escuro',
    description:
      'Etiqueta quadrada 5,6×5,6 cm na cor Azul Escuro para psicotrópicos e controlados (Portaria SVS/MS 344/98).',
    recommendedPrinter: 'Rolo Térmico 56×56 mm ou Folha A4 (3 col.)',
    columnsOnA4: 3,
    defaultColorScheme: 'azul_psicotropico',
  },
  {
    id: 'frac_liquido',
    name: 'Fracionamento 5,6×5,6 cm — Líquido Oral / Seringa Dosadora',
    shortName: 'Fracion. Líquido 5,6×5,6cm',
    category: 'fracionamento',
    tabGroup: 'fracionamento',
    widthMm: 56,
    heightMm: 56,
    binSizeReference: 'Etiqueta 5,6 × 5,6 cm (56 × 56 mm) · Multicor',
    description:
      'Etiqueta quadrada 5,6×5,6 cm para seringas orais e líquidos fracionados com destaque de volume (mL) e validade pós-fracionamento.',
    recommendedPrinter: 'Rolo Térmico 56×56 mm ou Folha A4 (3 col.)',
    columnsOnA4: 3,
  },
  {
    id: 'frac_ampola',
    name: 'Fracionamento 5,6×5,6 cm — Injetáveis / Alta Vigilância (MAV)',
    shortName: 'Fracion. Injetável 5,6×5,6cm',
    category: 'fracionamento',
    tabGroup: 'fracionamento',
    widthMm: 56,
    heightMm: 56,
    binSizeReference: 'Etiqueta 5,6 × 5,6 cm (56 × 56 mm) · Multicor',
    description:
      'Etiqueta quadrada 5,6×5,6 cm para kits unitários de ampolas, frascos-ampola e medicamentos de alta vigilância.',
    recommendedPrinter: 'Rolo Térmico 56×56 mm ou Folha A4 (3 col.)',
    columnsOnA4: 3,
  },

  // =========================================================================
  // ABA 2: BINS DE MEDICAMENTOS (7 × 2 cm — 70 × 20 mm)
  // =========================================================================
  {
    id: 'bin_med_70x20',
    name: 'Bin de Medicamento 7×2 cm — Cor Automática (70 × 20 mm)',
    shortName: 'Bin Med 7×2cm (Auto)',
    category: 'bin',
    tabGroup: 'bins_medicamentos',
    widthMm: 70,
    heightMm: 20,
    binSizeReference: 'Etiqueta 2 cm altura × 7 cm largura (70 × 20 mm) · Automático',
    description:
      'Etiqueta frontal 7×2 cm para bins de medicamentos com forma farmacêutica centralizada na faixa colorida, nome do medicamento e dose.',
    recommendedPrinter: 'Rolo Térmico 70×20 mm ou Folha A4 (2 col.)',
    columnsOnA4: 2,
    binColorTheme: 'clinical_auto',
  },
  {
    id: 'bin_med_70x20_comum',
    name: 'Bin de Medicamento 7×2 cm — Comum (Verde Escuro)',
    shortName: 'Bin Med 7×2cm (Verde)',
    category: 'bin',
    tabGroup: 'bins_medicamentos',
    widthMm: 70,
    heightMm: 20,
    binSizeReference: 'Etiqueta 2 cm × 7 cm (70 × 20 mm) · Faixa Verde Escuro',
    description:
      'Etiqueta 7×2 cm com faixa verde escuro para medicamentos comuns, contendo forma farmacêutica centralizada, medicamento e dose.',
    recommendedPrinter: 'Rolo Térmico 70×20 mm ou Folha A4 (2 col.)',
    columnsOnA4: 2,
    defaultColorScheme: 'verde_comum',
    binColorTheme: 'clinical_auto',
  },
  {
    id: 'bin_med_70x20_antimicrobiano',
    name: 'Bin de Medicamento 7×2 cm — Antimicrobiano (Amarelo)',
    shortName: 'Bin Med 7×2cm (Amarelo)',
    category: 'bin',
    tabGroup: 'bins_medicamentos',
    widthMm: 70,
    heightMm: 20,
    binSizeReference: 'Etiqueta 2 cm × 7 cm (70 × 20 mm) · Faixa Amarela',
    description:
      'Etiqueta 7×2 cm com faixa amarela para bins de antimicrobianos, contendo forma farmacêutica centralizada, medicamento e dose.',
    recommendedPrinter: 'Rolo Térmico 70×20 mm ou Folha A4 (2 col.)',
    columnsOnA4: 2,
    defaultColorScheme: 'laranja_antimicrobiano',
    binColorTheme: 'clinical_auto',
  },
  {
    id: 'bin_med_70x20_psicotropico',
    name: 'Bin de Medicamento 7×2 cm — Psicotrópico (Azul Escuro)',
    shortName: 'Bin Med 7×2cm (Azul)',
    category: 'bin',
    tabGroup: 'bins_medicamentos',
    widthMm: 70,
    heightMm: 20,
    binSizeReference: 'Etiqueta 2 cm × 7 cm (70 × 20 mm) · Faixa Azul Escuro',
    description:
      'Etiqueta 7×2 cm com faixa azul escuro para bins de psicotrópicos (Portaria 344), com forma farmacêutica centralizada, medicamento e dose.',
    recommendedPrinter: 'Rolo Térmico 70×20 mm ou Folha A4 (2 col.)',
    columnsOnA4: 2,
    defaultColorScheme: 'azul_psicotropico',
    binColorTheme: 'clinical_auto',
  },
  {
    id: 'bin_med_70x20_mav',
    name: 'Bin de Medicamento 7×2 cm — Alta Vigilância (Vermelho)',
    shortName: 'Bin Med 7×2cm (Vermelho)',
    category: 'bin',
    tabGroup: 'bins_medicamentos',
    widthMm: 70,
    heightMm: 20,
    binSizeReference: 'Etiqueta 2 cm × 7 cm (70 × 20 mm) · Faixa Vermelha MAV',
    description:
      'Etiqueta 7×2 cm com faixa vermelha para bins de Medicamentos de Alta Vigilância (MAV), com forma farmacêutica centralizada, medicamento e dose.',
    recommendedPrinter: 'Rolo Térmico 70×20 mm ou Folha A4 (2 col.)',
    columnsOnA4: 2,
    defaultColorScheme: 'vermelho_mav',
    binColorTheme: 'clinical_auto',
  },

  // =========================================================================
  // ABA 3: BINS DE MATERIAIS (AZUL) — 7,4 × 2,5 cm (74 × 25 mm)
  // =========================================================================
  {
    id: 'bin_azul_medio',
    name: 'Bin Azul 7,4×2,5 cm — Padrão (74 × 25 mm)',
    shortName: 'Bin Azul 7,4×2,5cm',
    category: 'bin_azul',
    tabGroup: 'bins_materiais_azul',
    widthMm: 74,
    heightMm: 25,
    binSizeReference: 'Etiqueta 2,5 cm altura × 7,4 cm largura (74 × 25 mm) · Faixa Azul',
    description:
      'Etiqueta frontal 7,4×2,5 cm para bins azuis no mesmo padrão dos bins de medicamentos, com apresentação centralizada na faixa azul, nome do item e medida.',
    recommendedPrinter: 'Rolo Térmico 74×25 mm ou Folha A4 (2 col.)',
    columnsOnA4: 2,
    binColorTheme: 'cesto_azul',
  },

  // =========================================================================
  // ABA 4: BINS DE MATERIAIS (PRETO) — 11,1 × 2,5 cm (111 × 25 mm)
  // =========================================================================
  {
    id: 'bin_preto_medio',
    name: 'Bin Preto 11,1×2,5 cm — Padrão (111 × 25 mm)',
    shortName: 'Bin Preto 11,1×2,5cm',
    category: 'bin_preto',
    tabGroup: 'bins_materiais_preto',
    widthMm: 111,
    heightMm: 25,
    binSizeReference: 'Etiqueta 2,5 cm altura × 11,1 cm largura (111 × 25 mm) · Faixa Preta',
    description:
      'Etiqueta frontal 11,1×2,5 cm para bins pretos no mesmo padrão dos bins de medicamentos, com apresentação centralizada na faixa preta, nome do item e medida.',
    recommendedPrinter: 'Rolo Térmico 111×25 mm ou Folha A4 (1 col.)',
    columnsOnA4: 1,
    binColorTheme: 'bin_preto',
  },

  // =========================================================================
  // PERSONALIZADO (Disponível em qualquer aba)
  // =========================================================================
  {
    id: 'custom',
    name: 'Tamanho Personalizado (Sob Medida em mm)',
    shortName: 'Personalizado (mm)',
    category: 'bin',
    tabGroup: 'bins_medicamentos',
    widthMm: 50,
    heightMm: 50,
    binSizeReference: 'Qualquer suporte plástico ou rolo térmico específico',
    description:
      'Ajuste livre de largura (30 a 150 mm) e altura (18 a 100 mm) com adaptação automática do layout.',
    recommendedPrinter: 'Qualquer impressora térmica ou folha A4',
    columnsOnA4: 3,
  },
];

export {
  ANVISA_IN_199_2022_ANNEX,
  TALL_MAN_DICTIONARY,
  resolveAnvisaIn199TallMan,
  suggestTallManName,
  tokenizeAnvisaIn199Text,
} from './anvisaIn199TallMan';

export {
  PORTARIA_344_LIST_OPTIONS,
  detectPortaria344ListByDcb,
  resolveMedicationControlStatus,
} from './portaria344Lists';
import { detectPortaria344ListByDcb } from './portaria344Lists';

/**
 * Compartilha exatamente a mesma lista de materiais hospitalares entre
 * "Bins de Materiais (Azul)" e "Bins de Materiais (Preto)".
 * O que diferencia cada aba é o tamanho/formato e estilo da etiqueta.
 */
export function getItemsForCategoryTab(
  items: MedicationItem[],
  tabId: WorkspaceCategoryTab
): MedicationItem[] {
  if (tabId === 'bins_materiais_azul' || tabId === 'bins_materiais_preto') {
    return items.filter(
      (m) =>
        m.itemType === 'Material Hospitalar' ||
        m.tabCategory === 'bins_materiais_azul' ||
        m.tabCategory === 'bins_materiais_preto'
    );
  }
  return items.filter(
    (m) =>
      m.itemType !== 'Material Hospitalar' &&
      m.tabCategory !== 'bins_materiais_azul' &&
      m.tabCategory !== 'bins_materiais_preto'
  );
}

/**
 * Banco de Dados completo atualizado com todos os medicamentos e materiais hospitalares
 * do Hospital Municipal de Quirinópolis (Relatório de Estoque por Lote G-HOSP — 36 páginas).
 * Todos iniciam com `batch: ''`, `expirationDate: ''` e `manufacturer: ''`, com `knownLots`
 * carregados para autocompletar lote e validade automaticamente na digitação, e com a
 * Lista da Portaria SVS/MS nº 344/98 preenchida para todos os medicamentos de controle especial.
 */
export const INITIAL_MEDICATIONS: MedicationItem[] = GHOSP_MEDICATIONS_CATALOG.map(
  (item) => {
    if (item.itemType === 'Material Hospitalar') {
      return item;
    }
    const normDcb = (item.dcbName || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const isMisoprostol = normDcb.includes('misoprostol');
    const isLoperamida = normDcb.includes('loperamida');
    const detectedList = detectPortaria344ListByDcb(item.dcbName);
    const isSpecialControl = Boolean(item.isControlled || detectedList);
    return {
      ...item,
      isControlled: isSpecialControl,
      controlledList: isSpecialControl
        ? item.controlledList || detectedList || 'Lista C1'
        : undefined,
      fractionationColor: isMisoprostol
        ? 'vermelho_mav'
        : isLoperamida
        ? 'verde_comum'
        : item.fractionationColor,
    };
  }
);

