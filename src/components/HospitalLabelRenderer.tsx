import React from 'react';
import {
  Lock,
  Snowflake,
  SunDim,
  ShieldAlert,
  Activity,
  Eye,
} from 'lucide-react';
import {
  LabelRenderConfig,
  MedicationItem,
  BinTemplateId,
  FractionationColorScheme,
  BinColorTheme,
} from '../types/label';
import {
  LABEL_TEMPLATES,
  resolveFractionationPalette,
  resolveMedicationControlStatus,
  tokenizeAnvisaIn199Text,
} from '../data/hospitalCatalog';
import {
  expandLabelAbbreviations,
  limitCommercialNamesToThree,
  resolveBrazilianCommercialNames,
  stripCommercialNamesFromDcb,
  stripPharmaceuticalSaltsForBin,
} from '../data/brazilianCommercialNames';
import { resolveMaxDailyDose } from '../data/brazilianMaxDailyDose';
import { Code128Svg } from './BarcodeSvg';
import { formatDoseTotalAndPerMl } from '../utils/doseFormatter';

interface HospitalLabelRendererProps {
  medication: MedicationItem;
  config: LabelRenderConfig;
  overrideTemplateId?: BinTemplateId;
  overrideKanbanBin?: 1 | 2;
  overrideColorScheme?: FractionationColorScheme;
  overrideBinColorTheme?: BinColorTheme;
  scale?: number;
}

export function formatBrDate(isoOrStr: string): string {
  if (!isoOrStr) return '__/__/____';
  const parts = isoOrStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoOrStr;
}

export const MAV_HIGH_ALERT_SIGN_SRC =
  './assets/images/mav-alert.jpg';

export const MavHighAlertSignIcon: React.FC<{
  className?: string;
  title?: string;
}> = ({
  className = 'w-4 h-4',
  title = 'Medicamento de Alta Vigilância (MAV)',
}) => (
  <img
    src={MAV_HIGH_ALERT_SIGN_SRC}
    alt="Sinal de Medicamento de Alta Vigilância (MAV)"
    title={title}
    className={`inline-block object-contain select-none shrink-0 bg-white rounded-xs ${className}`}
  />
);

const SCIENTIFIC_BINOMIAL_SPLIT_REGEX = /(\bSaccharomyces\s+boull?ardii\b)/gi;

function formatScientificBinomialCase(raw: string): string {
  const parts = raw.trim().split(/\s+/);
  if (parts.length < 2) return raw;
  const genus =
    parts[0].charAt(0).toUpperCase() + parts[0].slice(1).toLowerCase();
  const species = parts
    .slice(1)
    .map((p) => p.toLowerCase())
    .join(' ');
  return `${genus} ${species}`;
}

function renderWithScientificItalics(
  text: string,
  uppercaseOtherParts = false
): React.ReactNode {
  const chunks = text.split(SCIENTIFIC_BINOMIAL_SPLIT_REGEX);
  if (chunks.length === 1) {
    return uppercaseOtherParts ? text.toUpperCase() : text;
  }
  return chunks.map((chunk, idx) => {
    if (!chunk) return null;
    if (/^Saccharomyces\s+boull?ardii$/i.test(chunk)) {
      return (
        <em key={idx} className="italic">
          {formatScientificBinomialCase(chunk)}
        </em>
      );
    }
    return (
      <span key={idx} className="not-italic">
        {uppercaseOtherParts ? chunk.toUpperCase() : chunk}
      </span>
    );
  });
}

export const ScientificNameText: React.FC<{
  text: string;
  uppercaseOtherParts?: boolean;
}> = ({ text, uppercaseOtherParts = false }) => (
  <>{renderWithScientificItalics(text, uppercaseOtherParts)}</>
);

// Render drug name with Tall Man Lettering EXCLUSIVELY for IFAs in ANVISA IN nº 199/2022
export const TallManText: React.FC<{
  dcbName: string;
  tallManName: string;
  useTallMan: boolean;
  uppercasePreservingTallMan?: boolean;
  className?: string;
}> = ({
  dcbName,
  tallManName,
  useTallMan,
  uppercasePreservingTallMan = false,
  className = '',
}) => {
  const segments = tokenizeAnvisaIn199Text(dcbName, tallManName, useTallMan);

  return (
    <span className={className}>
      {segments.map((seg, i) => {
        if (seg.isTallManHighlight) {
          return (
            <span
              key={i}
              className="font-black underline decoration-[1.2px] underline-offset-[1px] tracking-wide"
            >
              {seg.text}
            </span>
          );
        }
        // Quando em caixa alta com Tall Man ativo, mantém minúsculas apenas dentro do IFA oficial da IN 199/2022
        // para preservar o contraste visual do Tall Man Lettering, e mantém nomes científicos em itálico com grafia binomial.
        return (
          <span key={i}>
            {renderWithScientificItalics(
              seg.text,
              uppercasePreservingTallMan && !seg.isPartOfTallManWord
            )}
          </span>
        );
      })}
    </span>
  );
};

export const HospitalLabelRenderer: React.FC<HospitalLabelRendererProps> =
  React.memo(({
  medication,
  config,
  overrideTemplateId,
  overrideKanbanBin,
  overrideColorScheme,
  overrideBinColorTheme,
  scale = 1,
}) => {
  const activeTemplateId = overrideTemplateId || config.templateId;
  const templateSpec =
    LABEL_TEMPLATES.find((t) => t.id === activeTemplateId) || LABEL_TEMPLATES[0];

  const widthMm =
    activeTemplateId === 'custom' ? config.customWidthMm : templateSpec.widthMm;
  const heightMm =
    activeTemplateId === 'custom' ? config.customHeightMm : templateSpec.heightMm;

  const kanbanBin = overrideKanbanBin || medication.kanbanBinNumber || 1;

  // Determine Bin Color Theme (Bins de Medicamentos vs Bins de Materiais Azul vs Bins de Materiais Preto)
  const effectiveBinTheme: BinColorTheme =
    overrideBinColorTheme ||
    templateSpec.binColorTheme ||
    (medication.tabCategory === 'bins_materiais_azul'
      ? 'cesto_azul'
      : medication.tabCategory === 'bins_materiais_preto'
      ? 'bin_preto'
      : config.binColorTheme || 'clinical_auto');

  const isHospitalMaterialItem =
    medication.itemType === 'Material Hospitalar';
  const isBlueMaterialBin =
    effectiveBinTheme === 'cesto_azul' || templateSpec.category === 'bin_azul';
  const isBlackMaterialBin =
    effectiveBinTheme === 'bin_preto' || templateSpec.category === 'bin_preto';

  // Remove nomes comerciais do campo do princípio ativo e move sais na frente para depois do princípio ativo
  const cleanDcb = stripCommercialNamesFromDcb(medication.dcbName);
  const trimmedCode = medication.code?.trim() || '';
  const controlStatus = resolveMedicationControlStatus(medication);
  const isControlledMedication = controlStatus.isControlled;
  const resolvedControlledList = controlStatus.listCode || 'Lista C1';

  // Resolve nomes comerciais brasileiros (Referência / Similares, máximo 3, sem marcas genéricas)
  const resolvedCommercialNames = limitCommercialNamesToThree(
    medication.commercialName?.trim() ||
      resolveBrazilianCommercialNames(
        cleanDcb,
        medication.pharmaceuticalForm,
        medication.itemType
      )
  );

  // Expande abreviações para exibir sempre informações completas sem reticências
  const fullTherapeuticClass = expandLabelAbbreviations(
    medication.therapeuticClass
  );
  const fullRoute = expandLabelAbbreviations(medication.route);
  const fullAudience = expandLabelAbbreviations(medication.targetAudience);
  const fullPharmaceuticalForm = expandLabelAbbreviations(
    medication.pharmaceuticalForm
  );
  const fullMaxDailyDose =
    medication.maxDailyDose?.trim() ||
    resolveMaxDailyDose(
      cleanDcb,
      fullRoute,
      fullAudience,
      medication.itemType
    );
  const fullStorageNotes = expandLabelAbbreviations(
    medication.storageNotes || ''
  );

  // Padroniza a exibição da dose com dose total e dose por mL (ex: 10 mg/2,5 mL (4 mg/mL))
  // Remove o rótulo genérico "Padrão Hospitalar" para materiais sem tamanho específico
  const rawConcentration = /^\s*padr[aã]o\s+hospitalar\s*$/i.test(
    medication.concentration || ''
  )
    ? ''
    : medication.concentration;
  const formattedDose = medication.isCustomConcentration
    ? (rawConcentration || '').trim()
    : formatDoseTotalAndPerMl(rawConcentration, medication.volumeMl);

  const fontMultiplier =
    config.fontScale === 'compact' ? 0.9 : config.fontScale === 'large' ? 1.12 : 1;

  // Determine top clinical or bin-color stripe style for Bins
  const getHeaderStripeStyle = () => {
    if (!config.showColorHeaderStripe) {
      return 'bg-slate-900 text-white border-b border-black';
    }
    if (isBlueMaterialBin && isHospitalMaterialItem) {
      return 'bg-[#1D4ED8] text-white border-b border-[#1E3A8A]';
    }
    if (isBlackMaterialBin && isHospitalMaterialItem) {
      return 'bg-[#090D16] text-white border-b border-black';
    }
    if (medication.isHighAlert) {
      return 'bg-[#B91C1C] text-white border-b border-red-900';
    }
    if (medication.isControlled && !/\bloperamida\b/i.test(cleanDcb)) {
      return 'bg-[#1E3A8A] text-white border-b border-blue-950';
    }
    if (medication.isAntimicrobial) {
      return 'bg-[#FACC15] text-slate-950 border-b border-yellow-600';
    }
    if (medication.isThermolabile) {
      return 'bg-[#0284C7] text-white border-b border-sky-900';
    }
    return 'bg-[#15803D] text-white border-b border-emerald-950';
  };

  // Wrapper style using physical millimeters
  const containerStyle: React.CSSProperties = {
    width: `${widthMm}mm`,
    height: `${heightMm}mm`,
    transform: scale !== 1 ? `scale(${scale})` : undefined,
    transformOrigin: 'top left',
    fontSize: `${fontMultiplier * 100}%`,
  };

  const borderClass = config.showBorderCutlines
    ? isBlueMaterialBin && isHospitalMaterialItem
      ? 'border-[1.5px] border-dashed border-[#1D4ED8] print:border-[#1D4ED8]'
      : isBlackMaterialBin && isHospitalMaterialItem
      ? 'border-[1.5px] border-dashed border-[#090D16] print:border-[#090D16]'
      : 'border-[1.5px] border-dashed border-slate-500 print:border-slate-700'
    : isBlueMaterialBin && isHospitalMaterialItem
    ? 'border-[1.5px] border-[#1D4ED8] print:border-[#1D4ED8]'
    : isBlackMaterialBin && isHospitalMaterialItem
    ? 'border-[1.5px] border-[#090D16] print:border-[#090D16]'
    : 'border-[1.5px] border-slate-800';

  // ============================================================================
  // 1. ETIQUETAS DE FRACIONAMENTO 5,6 × 5,6 cm (56 × 56 mm) MULTICORES
  // ============================================================================
  if (templateSpec.category === 'fracionamento') {
    const effectiveScheme =
      overrideColorScheme || config.fractionationColorScheme || 'auto';
    const palette = resolveFractionationPalette(
      medication,
      effectiveScheme,
      activeTemplateId
    );

    const isLiquid =
      activeTemplateId === 'frac_liquido' || Boolean(medication.volumeMl);

    const isFerripolimaltose =
      /\bferripolimaltose\b/i.test(cleanDcb) &&
      /333\s*mg/i.test(`${cleanDcb} ${formattedDose}`) &&
      /100\s*mg/i.test(`${cleanDcb} ${formattedDose}`);

    const isNirmatrelvir = /\bnirmatrelvir\b/i.test(cleanDcb);
    const fracAdministrationNote = isNirmatrelvir
      ? '2 comprimidos de Nirmatrelvir e 1 de Ritonavir (administrar os 3 comprimidos juntos)'
      : '';

    const fracDisplayName = isFerripolimaltose ? 'Ferripolimaltose' : cleanDcb;
    const fracDisplayDose = isFerripolimaltose
      ? '333mg (100mg de Ferro)'
      : formattedDose;

    const fullTitleLen = fracDisplayName.length;
    const doseCharLen = (fracDisplayDose || '').length;

    const middleInfoCharCount =
      (resolvedCommercialNames ? resolvedCommercialNames.length + 18 : 0) +
      fullTherapeuticClass.length +
      fullRoute.length +
      fullAudience.length +
      fullPharmaceuticalForm.length +
      (fullMaxDailyDose ? fullMaxDailyDose.length + 20 : 0) +
      (fracAdministrationNote ? fracAdministrationNote.length + 25 : 0);

    const effectiveMiddleChars = medication.isHighAlert
      ? Math.round(middleInfoCharCount * 1.2)
      : middleInfoCharCount;

    const isSaccharomycesMed = /\bsaccharomyces\s+boull?ardii\b/i.test(
      fracDisplayName
    );
    const isSorbitolLaurilMed =
      /\bsorbitol\b/i.test(fracDisplayName) &&
      /\blaurilsulfato\b/i.test(fracDisplayName);

    const fitFracTitleSingleLine = fullTitleLen >= 19 && fullTitleLen <= 29;
    const isMultiLineTitle = !fitFracTitleSingleLine && fullTitleLen > 18;

    const totalDensityScore =
      fullTitleLen * 1.4 +
      doseCharLen * 1.3 +
      effectiveMiddleChars +
      (isMultiLineTitle ? 35 : 0);

    const isUltraDense =
      totalDensityScore > 310 || effectiveMiddleChars > 255;
    const isVeryDense =
      totalDensityScore > 255 || effectiveMiddleChars > 205;
    const isModeratelyDense =
      totalDensityScore > 210 || effectiveMiddleChars > 165;

    const fracSingleLineFontPx = fitFracTitleSingleLine
      ? isSaccharomycesMed
        ? Math.max(
            11.5,
            Math.min(13.8, Number((198 / (fullTitleLen * 0.54)).toFixed(1)))
          )
        : Math.max(
            9.4,
            Math.min(13.2, Number((198 / (fullTitleLen * 0.72)).toFixed(1)))
          )
      : undefined;

    const fracTitleSizeClass = fitFracTitleSingleLine
      ? 'leading-[1.08] tracking-tight whitespace-nowrap'
      : isSorbitolLaurilMed && !isUltraDense && !isVeryDense
      ? 'text-[14.2px] leading-[1.06] whitespace-normal'
      : isUltraDense
      ? fullTitleLen <= 28
        ? 'text-[11.2px] leading-[1.06] whitespace-normal'
        : 'text-[10.2px] leading-[1.06] whitespace-normal'
      : isVeryDense
      ? fullTitleLen <= 26
        ? 'text-[12.2px] leading-[1.07] whitespace-normal'
        : 'text-[10.8px] leading-[1.06] whitespace-normal'
      : fullTitleLen <= 22
      ? 'text-[14.5px] leading-[1.08] whitespace-normal'
      : fullTitleLen <= 36
      ? 'text-[12.8px] leading-[1.08] whitespace-normal'
      : 'text-[11.2px] leading-[1.06] whitespace-normal';

    const doseFullText = fracDisplayDose ? `DOSE: ${fracDisplayDose}` : '';
    const doseFullLen = doseFullText.length;
    const hasLiquidBadge = Boolean(isLiquid && medication.volumeMl);
    const fitFracDoseSingleLine = doseFullLen > 20 && doseFullLen <= 34;
    const fracSingleLineDosePx = fitFracDoseSingleLine
      ? Math.max(
          8.6,
          Math.min(
            11.6,
            Number(
              (
                (hasLiquidBadge ? 148 : 184) /
                (doseFullLen * 0.62)
              ).toFixed(1)
            )
          )
        )
      : undefined;

    const doseTextSizeClass = fitFracDoseSingleLine
      ? 'leading-[1.06] tracking-tight whitespace-nowrap'
      : isUltraDense || doseCharLen > 34
      ? 'text-[10px] leading-[1.06] whitespace-normal'
      : isVeryDense || doseCharLen > 24
      ? 'text-[11px] leading-[1.06] whitespace-normal'
      : 'text-[12.2px] leading-[1.06] whitespace-normal';

    const middleInfoSizeClass = isUltraDense
      ? 'text-[8px] leading-[1.06] space-y-[0.3px]'
      : isVeryDense
      ? 'text-[8.6px] leading-[1.08] space-y-[0.5px]'
      : isModeratelyDense
      ? 'text-[9.2px] leading-[1.1] space-y-[0.6px]'
      : effectiveMiddleChars <= 135
      ? 'text-[10.5px] leading-[1.15] space-y-[1px]'
      : 'text-[9.8px] leading-[1.12] space-y-[0.8px]';

    return (
      <div
        style={{
          ...containerStyle,
          borderColor: config.showColorHeaderStripe
            ? palette.borderHex
            : '#334155',
          borderWidth: '1.5px',
          borderStyle: config.showBorderCutlines ? 'dashed' : 'solid',
        }}
        className="physical-label-surface bg-white text-black overflow-hidden flex flex-col justify-between select-none box-border"
      >
        {/* Top Colored Title Bar */}
        <div
          style={{
            backgroundColor: config.showColorHeaderStripe
              ? palette.headerBgHex
              : '#0F172A',
            color: config.showColorHeaderStripe
              ? palette.headerTextHex || '#FFFFFF'
              : '#FFFFFF',
          }}
          className="w-full px-1.5 py-[2.5px] flex items-center justify-center shrink-0"
        >
          <span className="w-full block text-[10px] font-black tracking-wider uppercase text-center leading-none whitespace-nowrap">
            {palette.categoryBannerText}
          </span>
        </div>

        {/* Center Body */}
        <div className="px-[5px] py-[2px] flex-1 flex flex-col justify-between min-h-0">
          {/* Bloco Superior (Acima da Linha Separadora): Código acima à esquerda, Princípio Ativo, Dose e Informações Clínicas em fonte ampliada + Símbolo MAV */}
          <div className="flex-1 flex flex-col justify-between min-h-0 min-w-0">
            <div className="w-full shrink-0">
              {/* Código acima do princípio ativo, alinhado à esquerda, seguido da sinalização de Controle Especial e Lista */}
              {(trimmedCode || isControlledMedication) && (
                <div
                  className={`w-full flex flex-wrap items-center gap-1 ${
                    trimmedCode && isControlledMedication
                      ? 'text-[7.8px]'
                      : 'text-[8.4px]'
                  } font-mono font-bold text-slate-800 leading-none text-left mb-[1.5px]`}
                >
                  {trimmedCode && (
                    <span className="whitespace-nowrap">Código: {trimmedCode}</span>
                  )}
                  {trimmedCode && isControlledMedication && (
                    <span className="whitespace-nowrap">·</span>
                  )}
                  {isControlledMedication && (
                    <span
                      style={{ color: palette.badgeTextHex }}
                      className="font-sans font-black tracking-tight uppercase leading-none whitespace-nowrap"
                    >
                      ⚠ CONTROLE ESPECIAL · {resolvedControlledList.toUpperCase()}
                    </span>
                  )}
                </div>
              )}

              {/* Princípio Ativo (sem nomes comerciais, sal no padrão DCB oficial, sem ponto final) */}
              <div
                style={
                  fracSingleLineFontPx
                    ? { fontSize: `${fracSingleLineFontPx}px` }
                    : undefined
                }
                className={`w-full ${fracTitleSizeClass} pb-[1.5px] font-black text-black text-left`}
              >
                <TallManText
                  dcbName={fracDisplayName}
                  tallManName={fracDisplayName}
                  useTallMan={config.useTallMan}
                  uppercasePreservingTallMan={true}
                />
              </div>

              {/* Dose Box (Dose total e dose por mL) com texto ampliado e destaque de segurança */}
              {(fracDisplayDose || fracAdministrationNote) && (
                <div
                  style={{
                    backgroundColor: palette.softBgHex,
                    borderColor: palette.borderHex,
                  }}
                  className="w-full mt-[2px] px-1.5 py-[1.5px] border rounded-xs flex flex-col gap-[1px]"
                >
                  {fracDisplayDose && (
                    <div className="w-full flex items-center justify-between gap-1">
                      <span
                        style={
                          fracSingleLineDosePx
                            ? { fontSize: `${fracSingleLineDosePx}px` }
                            : undefined
                        }
                        className={`flex-1 min-w-0 ${doseTextSizeClass} font-black text-black`}
                      >
                        DOSE: {fracDisplayDose}
                      </span>
                      {isLiquid && medication.volumeMl && (
                        <span className="font-mono text-[9px] font-black text-black bg-white px-1 py-[0.5px] border border-slate-400 leading-none whitespace-nowrap shrink-0">
                          {medication.volumeMl}
                        </span>
                      )}
                    </div>
                  )}
                  {fracAdministrationNote && (
                    <div className="w-full text-[8.2px] leading-[1.1] font-extrabold text-black whitespace-normal">
                      {fracAdministrationNote}
                    </div>
                  )}
                </div>
              )}

              {/* Linha separadora depois do quadro da dose */}
              <div className="mt-[2px] border-b border-slate-300" />
            </div>

            {/* Campos Clínicos ampliados no meio da etiqueta + Símbolo de Alta Vigilância (MAV) na camada inferior */}
            <div className="relative isolate flex-1 py-[1.5px] flex items-center justify-between gap-1.5 min-h-0">
              <div
                className={`relative z-10 flex-1 min-w-0 ${middleInfoSizeClass} text-black whitespace-normal`}
              >
                {resolvedCommercialNames && (
                  <div>
                    <strong className="font-extrabold">Nomes comerciais:</strong>{' '}
                    {resolvedCommercialNames}
                  </div>
                )}
                <div>
                  <strong className="font-extrabold">Classe:</strong>{' '}
                  {fullTherapeuticClass}
                </div>
                <div>
                  <strong className="font-extrabold">Tipo de Uso:</strong>{' '}
                  {fullRoute}
                </div>
                <div>
                  <strong className="font-extrabold">Público:</strong>{' '}
                  {fullAudience}
                </div>
                <div>
                  <strong className="font-extrabold">Forma Farmacêutica:</strong>{' '}
                  {fullPharmaceuticalForm}
                </div>
                {fullMaxDailyDose && (
                  <div>
                    <strong className="font-extrabold">Dose máxima diária:</strong>{' '}
                    {fullMaxDailyDose}
                  </div>
                )}
              </div>

              {medication.isHighAlert && (
                <div className="relative z-0 pointer-events-none shrink-0 flex items-center justify-center pl-0.5 self-center">
                  <MavHighAlertSignIcon className="w-[8.5mm] h-[8.5mm]" />
                </div>
              )}
            </div>
          </div>

          {/* Linha Separadora e Rodapé de Rastreabilidade (Sem QR Code, sem abreviações) */}
          <div className="pt-[2px] border-t border-slate-400 flex items-end justify-between gap-1 shrink-0">
            {(() => {
              const lotLabel = `LOTE: ${medication.batch || '________'}`;
              const valLabel = `VALIDADE: ${formatBrDate(medication.expirationDate)}`;
              const totalChars = lotLabel.length + valLabel.length;
              const usablePx = config.barcodeType === 'code128' ? 132 : 186;
              const lotValFontPx = Math.max(
                6.0,
                Math.min(8.6, Number((usablePx / (totalChars * 0.62)).toFixed(1)))
              );
              return (
                <div className="font-mono leading-[1.14] tabular-nums flex-1 min-w-0 whitespace-normal">
                  <div
                    style={{ fontSize: `${lotValFontPx}px` }}
                    className="w-full flex flex-nowrap items-center justify-between gap-[2px]"
                  >
                    <span className="font-black text-black bg-slate-100 border border-slate-400 px-[3px] py-[0.5px] whitespace-nowrap leading-none">
                      {lotLabel}
                    </span>
                    <span
                      style={{
                        backgroundColor: palette.headerBgHex,
                        color: palette.headerTextHex || '#FFFFFF',
                      }}
                      className="font-black px-[3px] py-[0.5px] whitespace-nowrap leading-none"
                    >
                      {valLabel}
                    </span>
                  </div>

                  <div className="text-[8.2px] leading-[1.12] font-extrabold text-black mt-[1.5px]">
                    Responsável:{' '}
                    {medication.fractionatedBy ||
                      medication.pharmacistName ||
                      '________'}
                    {config.showPharmacistSignature && medication.pharmacistCrf
                      ? ` (${medication.pharmacistCrf})`
                      : ''}
                  </div>
                </div>
              );
            })()}

            {config.barcodeType === 'code128' && (
              <div className="shrink-0 w-12">
                <Code128Svg
                  value={medication.batch || medication.code}
                  height={16}
                  showText={false}
                />
              </div>
            )}
          </div>
        </div>

        {/* Barra Colorida Inferior */}
        <div
          style={{
            backgroundColor: config.showColorHeaderStripe
              ? palette.headerBgHex
              : '#0F172A',
            color: config.showColorHeaderStripe
              ? palette.headerTextHex || '#FFFFFF'
              : '#FFFFFF',
          }}
          className="w-full shrink-0 flex items-center justify-center px-0.5 py-[2px] text-[5.9px] font-black tracking-tighter text-center leading-tight"
        >
          <span className="w-full block text-center whitespace-nowrap">
            HOSPITAL MUNICIPAL DE QUIRINÓPOLIS - DEP. DE FARMÁCIA HOSPITALAR
          </span>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 2. BINS DE MEDICAMENTOS (70×20 mm), BINS AZUIS (74×25 mm) E BINS PRETOS (111×25 mm)
  //    Modelo idêntico: Faixa colorida superior centralizada, Código à esquerda,
  //    Nome principal em caixa alta (preservando Tall Man) e Dose/Medida.
  // ============================================================================
  const isUniformBinLabel =
    templateSpec.tabGroup === 'bins_medicamentos' ||
    templateSpec.tabGroup === 'bins_materiais_azul' ||
    templateSpec.tabGroup === 'bins_materiais_preto' ||
    activeTemplateId === 'custom';

  if (isUniformBinLabel) {
    const effectiveScheme =
      overrideColorScheme || config.fractionationColorScheme || 'auto';
    const basePalette = resolveFractionationPalette(
      medication,
      effectiveScheme,
      activeTemplateId
    );
    const palette =
      isBlueMaterialBin &&
      isHospitalMaterialItem &&
      !medication.isHighAlert &&
      effectiveScheme === 'auto'
        ? {
            ...basePalette,
            headerBgHex: '#1D4ED8',
            headerTextHex: '#FFFFFF',
            borderHex: '#1E3A8A',
            softBgHex: '#EFF6FF',
            badgeTextHex: '#1E3A8A',
          }
        : isBlackMaterialBin &&
          isHospitalMaterialItem &&
          !medication.isHighAlert &&
          effectiveScheme === 'auto'
        ? {
            ...basePalette,
            headerBgHex: '#090D16',
            headerTextHex: '#FFFFFF',
            borderHex: '#090D16',
            softBgHex: '#F8FAFC',
            badgeTextHex: '#0F172A',
          }
        : basePalette;

    const isTallerBin = heightMm >= 24;

    const isMaterialBinBanner = isHospitalMaterialItem;

    const normalizedBinDcb = cleanDcb
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    const normalizedBinRoute = (fullRoute || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    const isOralRehydrationSaltsBin =
      !isMaterialBinBanner &&
      /\bsais\s+para\s+reidrata[cç][aã]o\s+oral\b/i.test(cleanDcb);
    const isNevrixBin =
      !isMaterialBinBanner &&
      /\btiamina\b/.test(normalizedBinDcb) &&
      /\bcianocobalamina\b/.test(normalizedBinDcb);
    const isSaccharomycesBin =
      !isMaterialBinBanner &&
      /\bsaccharomyces\s+boull?ardii\b/i.test(cleanDcb);
    const isSorbitolLaurilBin =
      !isMaterialBinBanner &&
      /\bsorbitol\b/i.test(cleanDcb) &&
      /\blaurilsulfato\b/i.test(cleanDcb);

    const binRouteTag = (() => {
      if (isMaterialBinBanner) return null;
      const isCeftriaxona = normalizedBinDcb.includes('ceftriaxona');
      const isHeparina = normalizedBinDcb.includes('heparina');
      if (isCeftriaxona) {
        if (
          normalizedBinRoute.includes('intramuscular') &&
          !normalizedBinRoute.includes('endovenos')
        ) {
          return { banner: 'IM', code: 'USO INTRAMUSCULAR', dose: 'IM' };
        }
        if (
          normalizedBinRoute.includes('endovenos') &&
          !normalizedBinRoute.includes('intramuscular')
        ) {
          return { banner: 'EV', code: 'USO ENDOVENOSO', dose: 'EV' };
        }
      }
      if (isHeparina) {
        if (normalizedBinRoute.includes('subcutane')) {
          return {
            banner: 'SUBCUTÂNEA (SC)',
            code: 'USO SUBCUTÂNEO',
            dose: 'SC',
          };
        }
        if (
          normalizedBinRoute.includes('endovenos') ||
          normalizedBinRoute.includes('intravenos')
        ) {
          return {
            banner: 'ENDOVENOSA (EV)',
            code: 'USO ENDOVENOSO',
            dose: 'EV',
          };
        }
      }
      return null;
    })();

    const binFormattedDose =
      isOralRehydrationSaltsBin || isNevrixBin ? '' : formattedDose;
    const hasSecondLine = Boolean(binFormattedDose);

    const binDisplayName = isOralRehydrationSaltsBin
      ? 'Sais para Reidratação Oral'
      : isNevrixBin
      ? 'Nevrix'
      : !isHospitalMaterialItem
      ? stripPharmaceuticalSaltsForBin(cleanDcb)
      : cleanDcb;

    const nameLength = binDisplayName.trim().length;
    const widthAdjustedLen =
      widthMm >= 100 ? Math.round(nameLength * 0.62) : nameLength;
    const effectiveNameLen = hasSecondLine
      ? widthAdjustedLen
      : Math.round(widthAdjustedLen * 0.82);

    const baseNameFontPx = isTallerBin
      ? effectiveNameLen <= 16
        ? 21
        : effectiveNameLen <= 26
        ? 17.5
        : effectiveNameLen <= 38
        ? 14.8
        : effectiveNameLen <= 54
        ? 12.6
        : effectiveNameLen <= 72
        ? 11
        : 9.6
      : effectiveNameLen <= 16
      ? 18
      : effectiveNameLen <= 26
      ? 15.5
      : effectiveNameLen <= 38
      ? 13.2
      : effectiveNameLen <= 54
      ? 11.4
      : effectiveNameLen <= 72
      ? 10
      : 8.8;

    const nameSizeClass = isTallerBin
      ? effectiveNameLen <= 16
        ? 'text-[21px] leading-[1.06]'
        : effectiveNameLen <= 26
        ? 'text-[17.5px] leading-[1.08]'
        : effectiveNameLen <= 38
        ? 'text-[14.8px] leading-[1.08]'
        : effectiveNameLen <= 54
        ? 'text-[12.6px] leading-[1.08]'
        : effectiveNameLen <= 72
        ? 'text-[11px] leading-[1.07]'
        : 'text-[9.6px] leading-[1.06]'
      : effectiveNameLen <= 16
      ? 'text-[18px] leading-[1.08]'
      : effectiveNameLen <= 26
      ? 'text-[15.5px] leading-[1.08]'
      : effectiveNameLen <= 38
      ? 'text-[13.2px] leading-[1.08]'
      : effectiveNameLen <= 54
      ? 'text-[11.4px] leading-[1.08]'
      : effectiveNameLen <= 72
      ? 'text-[10px] leading-[1.06]'
      : 'text-[8.8px] leading-[1.05]';

    const doseLength = (binFormattedDose || '').trim().length;
    const effectiveDoseLen =
      widthMm >= 100 ? Math.round(doseLength * 0.65) : doseLength;
    const doseSizeClass = isTallerBin
      ? effectiveDoseLen <= 18
        ? 'text-[16.5px] leading-[1.05]'
        : effectiveDoseLen <= 30
        ? 'text-[14px] leading-[1.05]'
        : 'text-[11.8px] leading-[1.05]'
      : effectiveDoseLen <= 18
      ? 'text-[14.5px] leading-[1.05]'
      : effectiveDoseLen <= 30
      ? 'text-[12.2px] leading-[1.05]'
      : 'text-[10.5px] leading-[1.05]';

    // Para bins de medicamentos: se o princípio ativo sozinho já ocupar 2 ou mais linhas
    // (ex.: HEMIFUMARATO DE BISOPROLOL / CLORIDRATO DE amioDARONA), a dose é colocada na
    // frente do princípio ativo para que a etiqueta permaneça limpa em apenas 2 linhas.
    const countWrappedLines = (tokens: string[], maxChars: number): number => {
      if (tokens.length === 0) return 0;
      let lines = 1;
      let currentLen = 0;
      for (const token of tokens) {
        if (currentLen === 0) {
          currentLen = token.length;
        } else if (currentLen + 1 + token.length <= maxChars) {
          currentLen += 1 + token.length;
        } else {
          lines += 1;
          currentLen = token.length;
        }
      }
      return lines;
    };

    const usableBinWidthPx =
      (widthMm * 96) / 25.4 - 16 - (medication.isHighAlert ? 42 : 0);
    const nameTokens = binDisplayName.trim().split(/\s+/).filter(Boolean);
    const maxCharsAtBaseName = Math.max(
      10,
      Math.floor(usableBinWidthPx / (baseNameFontPx * 0.72))
    );
    const estimatedNameLines = countWrappedLines(nameTokens, maxCharsAtBaseName);

    // Em bins de medicamentos, prioriza o nome inteiro na 1ª linha (ajustando a fonte até o mínimo legível)
    // e a dose limpa na 2ª linha, evitando quebrar doses combinadas (ex.: "250 MG/5 ML + 62,5 MG/5 ML")
    // no meio entre duas linhas.
    const minSingleLineNamePx = isTallerBin ? 11.2 : 10;
    const singleLineCharFactor = isSaccharomycesBin ? 0.54 : 0.74;
    const rawSingleLineNamePx =
      Math.floor(
        (usableBinWidthPx /
          (Math.max(1, binDisplayName.trim().length) * singleLineCharFactor)) *
          10
      ) / 10;
    const maxSingleLineNamePx = isSaccharomycesBin
      ? isTallerBin
        ? 19.5
        : 16.5
      : baseNameFontPx;
    const singleLineNamePx = Math.min(maxSingleLineNamePx, rawSingleLineNamePx);
    const fitMedicationNameSingleLine =
      !isMaterialBinBanner &&
      hasSecondLine &&
      !(isSorbitolLaurilBin && widthMm < 100) &&
      (isSaccharomycesBin || estimatedNameLines >= 2) &&
      singleLineNamePx >= minSingleLineNamePx;

    const customMultiLineBinNamePx =
      isSorbitolLaurilBin && !fitMedicationNameSingleLine
        ? isTallerBin
          ? 15.5
          : 13
        : undefined;

    const isCombinedOrLongDose =
      binFormattedDose.includes('+') || doseLength > 15;

    const inlineDoseWithName =
      !isMaterialBinBanner &&
      hasSecondLine &&
      !fitMedicationNameSingleLine &&
      !isCombinedOrLongDose &&
      estimatedNameLines >= 2;

    const baseDoseFontPx = isTallerBin
      ? effectiveDoseLen <= 18
        ? 16.5
        : effectiveDoseLen <= 30
        ? 14
        : 11.8
      : effectiveDoseLen <= 18
      ? 14.5
      : effectiveDoseLen <= 30
      ? 12.2
      : 10.5;
    const rawSingleLineDosePx =
      doseLength > 0
        ? Math.floor((usableBinWidthPx / (doseLength * 0.71)) * 10) / 10
        : baseDoseFontPx;
    const singleLineDosePx = Math.min(baseDoseFontPx, rawSingleLineDosePx);
    const fitMedicationDoseSingleLine =
      !isMaterialBinBanner &&
      hasSecondLine &&
      !inlineDoseWithName &&
      doseLength > 0 &&
      singleLineDosePx >= (isTallerBin ? 10 : 9.2) &&
      rawSingleLineDosePx < baseDoseFontPx;

    const keepDoseAtomic = doseLength <= 16;
    let inlineFontPx = baseNameFontPx;
    if (inlineDoseWithName) {
      const doseUpper = binFormattedDose.trim().toUpperCase();
      const combinedTokens = keepDoseAtomic
        ? [...nameTokens, doseUpper]
        : [...nameTokens, ...doseUpper.split(/\s+/).filter(Boolean)];
      const candidateSizes = isTallerBin
        ? [18, 16.5, 15.2, 14, 12.8, 11.6, 10.4, 9.4]
        : [15.5, 14.5, 13.5, 12.5, 11.5, 10.5, 9.6, 8.8];
      inlineFontPx = candidateSizes[candidateSizes.length - 1];
      for (const candidate of candidateSizes) {
        const maxChars = Math.max(
          10,
          Math.floor(usableBinWidthPx / (candidate * 0.74))
        );
        if (countWrappedLines(combinedTokens, maxChars) <= 2) {
          inlineFontPx = candidate;
          break;
        }
      }
    }

    const defaultBannerFallback = isMaterialBinBanner
      ? 'MATERIAL HOSPITALAR'
      : 'MEDICAMENTO';

    const hasMergedMaterials =
      isMaterialBinBanner &&
      Array.isArray(medication.mergedMaterials) &&
      medication.mergedMaterials.length > 0;

    const allMergedMaterials = hasMergedMaterials
      ? [
          {
            id: medication.id,
            code: trimmedCode,
            name: cleanDcb,
            measure: formattedDose,
            group: fullTherapeuticClass,
          },
          ...(medication.mergedMaterials || []).map((m) => {
            const cleanedMeasure = /^\s*padr[aã]o\s+hospitalar\s*$/i.test(
              m.concentration || ''
            )
              ? ''
              : (m.concentration || '').trim();
            return {
              id: m.id,
              code: (m.code || '').trim(),
              name: stripCommercialNamesFromDcb(m.dcbName),
              measure: cleanedMeasure,
              group: expandLabelAbbreviations(m.therapeuticClass || ''),
            };
          }),
        ]
      : [];

    const resolveBinTopStripeText = (): string => {
      if (hasMergedMaterials) {
        const uniqueGroups = Array.from(
          new Set(
            allMergedMaterials
              .map((item) => item.group.trim().toUpperCase())
              .filter(Boolean)
          )
        );
        if (uniqueGroups.length === 1) {
          return uniqueGroups[0];
        }
        if (uniqueGroups.length === 2) {
          const joined = `${uniqueGroups[0]} · ${uniqueGroups[1]}`;
          if (joined.length <= (widthMm >= 100 ? 48 : 34)) {
            return joined;
          }
        }
        return 'MATERIAIS HOSPITALARES';
      }

      if (isHospitalMaterialItem) {
        return (fullTherapeuticClass || 'MATERIAL HOSPITALAR').toUpperCase();
      }

      const rawBanner = (fullPharmaceuticalForm || defaultBannerFallback).trim();
      const normalizedDcb = cleanDcb
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      const isOralLiquidForm = /\b(xarope|solu[cç][aã]o\s+oral|suspens[aã]o\s+oral)\b/i.test(
        rawBanner
      );
      const isDualPresentationOralLiquid =
        isOralLiquidForm &&
        (/\bacebrofilina\b/.test(normalizedDcb) ||
          /\bambroxol\b/.test(normalizedDcb));

      if (!isDualPresentationOralLiquid) {
        return rawBanner.toUpperCase();
      }

      const normalizedAudience = (medication.targetAudience || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      const isAdultOnly =
        normalizedAudience.includes('adulto') &&
        !normalizedAudience.includes('pediatric') &&
        !normalizedAudience.includes('infantil');
      const isPediatricOnly =
        (normalizedAudience.includes('pediatric') ||
          normalizedAudience.includes('infantil')) &&
        !normalizedAudience.includes('adulto');

      if (!isAdultOnly && !isPediatricOnly) {
        return rawBanner.toUpperCase();
      }

      const baseForm = rawBanner
        .replace(/\s*\/\s*solu[cç][aã]o\s+oral\b/gi, '')
        .replace(/\s*(?:[-·—]\s*)?(?:uso\s+)?(?:adulto|pedi[aá]tric[ao]|infantil)\b/gi, '')
        .trim();

      if (isPediatricOnly) {
        if (/^solu[cç][aã]o\s+oral$/i.test(baseForm)) {
          return 'SOLUÇÃO ORAL PEDIÁTRICA';
        }
        return `${(baseForm || rawBanner).toUpperCase()} PEDIÁTRICO`;
      }

      return `${(baseForm || rawBanner).toUpperCase()} ADULTO`;
    };

    const topStripeText = resolveBinTopStripeText();

    const bannerTextClass = isTallerBin
      ? topStripeText.length > 26 && widthMm < 100
        ? 'text-[9.2px] leading-[1.1]'
        : 'text-[10.5px] leading-[1.1]'
      : topStripeText.length > 26
      ? 'text-[8.6px] leading-[1.1]'
      : 'text-[9.5px] leading-[1.1]';

    const codeLineTextClass = isTallerBin
      ? isControlledMedication
        ? 'text-[10.2px]'
        : 'text-[11.5px]'
      : isControlledMedication
      ? 'text-[9px]'
      : 'text-[10px]';

    const mergedCols =
      allMergedMaterials.length === 3 ? 3 : 2;
    const mergedRows = Math.max(
      1,
      Math.ceil(allMergedMaterials.length / mergedCols)
    );
    const mergedCellWidthMm = widthMm / mergedCols;
    const mergedCellHeightMm = Math.max(8, (heightMm - 4.8) / mergedRows);

    const resolveMergedCellTypography = (
      nameStr: string,
      measureStr: string
    ) => {
      const len = nameStr.trim().length + (measureStr ? Math.min(12, measureStr.length) * 0.35 : 0);
      const isCompactRow = mergedRows >= 2 || mergedCellHeightMm < 12;
      const isWideCell = mergedCellWidthMm >= 48;
      const isNarrowCell = mergedCellWidthMm < 30;

      if (isCompactRow) {
        const namePx = isWideCell
          ? len <= 24
            ? 9.6
            : len <= 38
            ? 8.4
            : 7.4
          : len <= 18
          ? 8.4
          : len <= 30
          ? 7.4
          : 6.5;
        return {
          codePx: isWideCell ? 7.4 : 6.6,
          namePx,
          measurePx: Math.max(6.4, namePx - 0.5),
          inlineMeasure: true,
        };
      }

      if (isWideCell) {
        const namePx =
          len <= 18
            ? 14.2
            : len <= 28
            ? 12.2
            : len <= 42
            ? 10.6
            : len <= 58
            ? 9.4
            : 8.2;
        return {
          codePx: 9.5,
          namePx,
          measurePx: Math.max(8.5, namePx - 1),
          inlineMeasure: false,
        };
      }

      if (isNarrowCell) {
        const namePx =
          len <= 14
            ? 10.2
            : len <= 24
            ? 8.8
            : len <= 38
            ? 7.8
            : 6.9;
        return {
          codePx: 7.2,
          namePx,
          measurePx: Math.max(6.8, namePx - 0.6),
          inlineMeasure: false,
        };
      }

      // Medium cell (~37 mm wide × 20 mm tall — e.g., 2 items on Bin Azul 74×25 or 3 items on Bin Preto 111×25)
      const namePx =
        len <= 16
          ? 12.2
          : len <= 26
          ? 10.5
          : len <= 38
          ? 9.2
          : len <= 54
          ? 8.2
          : 7.3;
      return {
        codePx: 8.4,
        namePx,
        measurePx: Math.max(7.6, namePx - 0.8),
        inlineMeasure: false,
      };
    };

    return (
      <div
        style={{
          ...containerStyle,
          borderColor: config.showColorHeaderStripe
            ? palette.borderHex
            : '#334155',
          borderWidth: '1.5px',
          borderStyle: config.showBorderCutlines ? 'dashed' : 'solid',
        }}
        className="physical-label-surface bg-white text-black overflow-hidden flex flex-col justify-between select-none box-border"
      >
        {/* Faixa Colorida Superior: Tipo de Material (ex.: EPI) para Bins de Materiais ou Forma Farmacêutica para Bins de Medicamentos */}
        <div
          style={{
            backgroundColor: config.showColorHeaderStripe
              ? palette.headerBgHex
              : '#0F172A',
            color: config.showColorHeaderStripe
              ? palette.headerTextHex || '#FFFFFF'
              : '#FFFFFF',
          }}
          className="w-full px-1.5 py-[1.8px] flex items-center justify-center shrink-0"
        >
          <span
            className={`w-full block ${bannerTextClass} font-black uppercase tracking-wide text-center whitespace-normal`}
          >
            {topStripeText}
          </span>
        </div>

        {/* Corpo da Etiqueta: Mesclada (2+ materiais) ou Item Único */}
        {hasMergedMaterials ? (
          <div
            className={`flex-1 min-h-0 bg-white grid ${
              mergedCols === 3 ? 'grid-cols-3' : 'grid-cols-2'
            }`}
            style={{
              gridTemplateRows: `repeat(${mergedRows}, minmax(0, 1fr))`,
            }}
          >
            {allMergedMaterials.map((item, idx) => {
              const colIdx = idx % mergedCols;
              const rowIdx = Math.floor(idx / mergedCols);
              const typo = resolveMergedCellTypography(item.name, item.measure);
              const showRightDivider = colIdx < mergedCols - 1;
              const showBottomDivider = rowIdx < mergedRows - 1;

              return (
                <div
                  key={`${item.id}-${idx}`}
                  className={`px-1 py-[1px] flex flex-col justify-center min-w-0 min-h-0 overflow-hidden ${
                    showRightDivider ? 'border-r border-slate-400' : ''
                  } ${showBottomDivider ? 'border-b border-slate-400' : ''}`}
                >
                  {item.code && (
                    <div
                      style={{ fontSize: `${typo.codePx}px` }}
                      className="w-full font-mono font-extrabold text-slate-900 leading-none text-left mb-[1px] whitespace-nowrap truncate"
                    >
                      {mergedCellWidthMm >= 48 && mergedRows === 1
                        ? `Código: ${item.code}`
                        : `Cód: ${item.code}`}
                    </div>
                  )}
                  <div className="w-full flex flex-col items-center justify-center text-center min-w-0">
                    {typo.inlineMeasure && item.measure ? (
                      <div
                        style={{ fontSize: `${typo.namePx}px` }}
                        className="w-full leading-[1.06] font-black uppercase text-black text-center whitespace-normal break-words"
                      >
                        {item.name.toUpperCase()}{' '}
                        <span className="text-slate-900">
                          {item.measure.toUpperCase()}
                        </span>
                      </div>
                    ) : (
                      <>
                        <div
                          style={{ fontSize: `${typo.namePx}px` }}
                          className="w-full leading-[1.06] font-black uppercase text-black text-center whitespace-normal break-words"
                        >
                          {item.name.toUpperCase()}
                        </div>
                        {item.measure && (
                          <div
                            style={{ fontSize: `${typo.measurePx}px` }}
                            className="w-full leading-[1.04] font-black uppercase text-slate-900 mt-[1px] text-center whitespace-normal break-words"
                          >
                            {item.measure.toUpperCase()}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex-1 px-1.5 py-[1.5px] flex flex-col justify-center min-h-0 bg-white relative isolate">
            {medication.isHighAlert && (
              <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex items-center justify-center z-0 pointer-events-none">
                <MavHighAlertSignIcon className="w-[10mm] h-[10mm]" />
              </div>
            )}
            {(trimmedCode || isControlledMedication || binRouteTag) && (
              <div
                className={`relative z-10 w-full flex flex-wrap items-center gap-1 text-left ${codeLineTextClass} font-mono font-extrabold text-slate-900 leading-none mb-[1.5px]`}
              >
                {trimmedCode && (
                  <span className="whitespace-nowrap">Código: {trimmedCode}</span>
                )}
                {trimmedCode && (binRouteTag || isControlledMedication) && (
                  <span className="whitespace-nowrap">·</span>
                )}
                {binRouteTag && (
                  <span
                    style={{ color: palette.badgeTextHex }}
                    className="font-sans font-black tracking-tight uppercase leading-none whitespace-nowrap"
                  >
                    {binRouteTag.code}
                  </span>
                )}
                {binRouteTag && isControlledMedication && (
                  <span className="whitespace-nowrap">·</span>
                )}
                {isControlledMedication && (
                  <span
                    style={{ color: palette.badgeTextHex }}
                    className="font-sans font-extrabold tracking-tight uppercase leading-none whitespace-nowrap"
                  >
                    ⚠ CONTROLE ESPECIAL · {resolvedControlledList.toUpperCase()}
                  </span>
                )}
              </div>
            )}
            <div
              className={`relative z-10 w-full flex flex-col items-center justify-center text-center min-w-0 ${
                medication.isHighAlert ? 'pr-[11mm]' : ''
              }`}
            >
              {inlineDoseWithName ? (
                <div
                  style={{ fontSize: `${inlineFontPx}px` }}
                  className="w-full leading-[1.08] pb-[1px] font-black text-black text-center whitespace-normal"
                >
                  <TallManText
                    dcbName={binDisplayName}
                    tallManName={binDisplayName}
                    useTallMan={config.useTallMan}
                    uppercasePreservingTallMan={true}
                  />{' '}
                  <span
                    className={`uppercase text-slate-900 ${
                      keepDoseAtomic ? 'whitespace-nowrap' : ''
                    }`}
                  >
                    {binFormattedDose.toUpperCase()}
                  </span>
                </div>
              ) : (
                <>
                  <div
                    style={
                      fitMedicationNameSingleLine
                        ? { fontSize: `${singleLineNamePx}px`, lineHeight: 1.08 }
                        : customMultiLineBinNamePx
                        ? {
                            fontSize: `${customMultiLineBinNamePx}px`,
                            lineHeight: 1.03,
                          }
                        : undefined
                    }
                    className={`w-full ${
                      fitMedicationNameSingleLine || customMultiLineBinNamePx
                        ? ''
                        : nameSizeClass
                    } pb-[1px] font-black text-black text-center ${
                      fitMedicationNameSingleLine
                        ? 'whitespace-nowrap'
                        : 'whitespace-normal [text-wrap:balance]'
                    }`}
                  >
                    <TallManText
                      dcbName={binDisplayName}
                      tallManName={binDisplayName}
                      useTallMan={config.useTallMan}
                      uppercasePreservingTallMan={true}
                    />
                  </div>
                  {binFormattedDose && (
                    <div
                      style={
                        fitMedicationDoseSingleLine
                          ? { fontSize: `${singleLineDosePx}px`, lineHeight: 1.05 }
                          : customMultiLineBinNamePx
                          ? { lineHeight: 1.03 }
                          : undefined
                      }
                      className={`w-full ${
                        fitMedicationDoseSingleLine ? '' : doseSizeClass
                      } font-black uppercase text-slate-900 ${
                        customMultiLineBinNamePx ? 'mt-[1px]' : 'mt-[2px]'
                      } text-center ${
                        fitMedicationDoseSingleLine
                          ? 'whitespace-nowrap'
                          : 'whitespace-normal'
                      }`}
                    >
                      {binFormattedDose.toUpperCase()}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // 3. ULTRA-COMPACT CUSTOM MATERIAL BIN (altura <= 22 mm)
  // ============================================================================
  if (heightMm <= 22) {
    return (
      <div
        style={containerStyle}
        className={`physical-label-surface bg-white text-black overflow-hidden flex flex-col justify-between select-none box-border ${borderClass}`}
      >
        <div
          className={`px-1.5 py-0.5 flex items-center justify-between gap-1 text-[6.5px] font-bold leading-tight ${getHeaderStripeStyle()}`}
        >
          <span className="font-mono flex-1 min-w-0 whitespace-normal">
            {medication.aisle} · {medication.shelf} · {medication.binPosition}
          </span>
          <div className="flex items-center gap-1 shrink-0">
            {isBlueMaterialBin && (
              <span className="bg-white text-[#1D4ED8] px-1 py-0.2 font-extrabold text-[6px] whitespace-nowrap">
                CESTO AZUL
              </span>
            )}
            {isBlackMaterialBin && (
              <span className="bg-white text-black px-1 py-0.2 font-extrabold text-[6px] whitespace-nowrap">
                BIN PRETO
              </span>
            )}
            {medication.isHighAlert && (
              <span className="inline-flex items-center gap-0.5 bg-white text-red-700 px-1 py-0.2 font-extrabold text-[6px] whitespace-nowrap">
                <MavHighAlertSignIcon className="w-3 h-3" />
                ALTA VIGILÂNCIA
              </span>
            )}
          </div>
        </div>

        <div className="flex-1 px-1.5 py-0.5 flex items-center justify-between gap-1 min-h-0">
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            {(trimmedCode || isControlledMedication) && (
              <div className="flex flex-wrap items-center gap-1 text-[9px] font-mono font-extrabold text-slate-900 leading-none text-left mb-[1px]">
                {trimmedCode && (
                  <span className="whitespace-nowrap">Código: {trimmedCode}</span>
                )}
                {trimmedCode && isControlledMedication && (
                  <span className="whitespace-nowrap">·</span>
                )}
                {isControlledMedication && (
                  <span className="text-[#991B1B] font-sans font-extrabold tracking-tight uppercase leading-none whitespace-nowrap">
                    ⚠ CONTROLE ESPECIAL · {resolvedControlledList.toUpperCase()}
                  </span>
                )}
              </div>
            )}
            <div className="text-[9.5px] font-extrabold leading-tight text-black text-left break-words whitespace-normal">
              <TallManText
                dcbName={
                  medication.itemType !== 'Material Hospitalar'
                    ? stripPharmaceuticalSaltsForBin(cleanDcb)
                    : cleanDcb
                }
                tallManName={
                  medication.itemType !== 'Material Hospitalar'
                    ? stripPharmaceuticalSaltsForBin(cleanDcb)
                    : cleanDcb
                }
                useTallMan={config.useTallMan}
              />
            </div>
            <div className="text-[8px] font-extrabold text-slate-900 leading-tight mt-0.5 break-words whitespace-normal">
              {formattedDose}
              {formattedDose && fullRoute ? ' · ' : ''}
              <span className="font-semibold">{fullRoute}</span>
            </div>
            <div className="text-[6.5px] font-mono text-slate-700 leading-tight mt-0.5 break-words whitespace-normal tabular-nums">
              Curva {medication.abcCurve} · Estoque Mínimo:{' '}
              {medication.stockMin}
            </div>
          </div>

          {config.barcodeType === 'code128' && (
            <div className="shrink-0 w-16">
              <Code128Svg value={medication.code} height={18} showText={false} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // 4. CARTÃO KANBAN DUPLO BIN COMPLETO (100x70mm)
  //    Supports: bin_azul_kanban, bin_preto_kanban
  // ============================================================================
  if (
    activeTemplateId === 'bin_azul_kanban' ||
    activeTemplateId === 'bin_preto_kanban'
  ) {
    const isReserveBin = kanbanBin === 2;
    return (
      <div
        style={containerStyle}
        className={`physical-label-surface bg-white text-black overflow-hidden flex flex-col justify-between select-none box-border ${borderClass}`}
      >
        <div
          className={`px-2.5 py-1.5 flex items-center justify-between gap-2 text-[8.5px] font-extrabold leading-tight ${
            isReserveBin
              ? 'bg-amber-600 text-white border-b-2 border-black'
              : getHeaderStripeStyle()
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="bg-white text-black px-1.5 py-0.5 font-mono font-extrabold text-[8px] shrink-0">
              BIN {kanbanBin}/2
            </span>
            <span className="break-words whitespace-normal">
              {isBlueMaterialBin
                ? `KANBAN CESTO AZUL · BIN ${kanbanBin} (${
                    isReserveBin ? 'RESERVA' : 'CONSUMO'
                  })`
                : isBlackMaterialBin
                ? `KANBAN BIN PRETO · BIN ${kanbanBin} (${
                    isReserveBin ? 'RESERVA' : 'CONSUMO'
                  })`
                : isReserveBin
                ? 'CARTÃO KANBAN · BIN 2 (RESERVA — ACIONAR REPOSIÇÃO AO ABRIR)'
                : 'ETIQUETA KANBAN · BIN 1 (CONSUMO PRIMÁRIO)'}
            </span>
          </div>
          <span className="font-mono text-[8.5px] shrink-0">
            Código: {medication.code}
          </span>
        </div>

        <div className="p-2.5 flex-1 flex flex-col justify-between min-h-0">
          <div className="border-b border-slate-300 pb-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                {(trimmedCode || isControlledMedication) && (
                  <div className="flex flex-wrap items-center gap-1 text-[7.5px] font-mono font-bold text-slate-600 leading-none text-left mb-[1.5px]">
                    {trimmedCode && <span>Código: {trimmedCode}</span>}
                    {trimmedCode && isControlledMedication && <span>·</span>}
                    {isControlledMedication && (
                      <span className="text-[#991B1B] font-sans font-extrabold tracking-tight uppercase leading-none">
                        ⚠ CONTROLE ESPECIAL · {resolvedControlledList.toUpperCase()}
                      </span>
                    )}
                  </div>
                )}
                <div className="text-[14px] font-black leading-[1.2] text-black text-left break-words whitespace-normal">
                  <TallManText
                    dcbName={
                      medication.itemType !== 'Material Hospitalar'
                        ? stripPharmaceuticalSaltsForBin(cleanDcb)
                        : cleanDcb
                    }
                    tallManName={
                      medication.itemType !== 'Material Hospitalar'
                        ? stripPharmaceuticalSaltsForBin(cleanDcb)
                        : cleanDcb
                    }
                    useTallMan={config.useTallMan}
                  />
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <span className="font-mono text-[9px] font-extrabold border border-black px-1.5 py-0.5">
                  CURVA {medication.abcCurve}·{medication.xyzCurve}
                </span>
              </div>
            </div>

            <div className="text-[11px] font-extrabold text-slate-900 mt-0.5 break-words whitespace-normal">
              {formattedDose}
              {formattedDose ? ' — ' : ''}
              <span className="font-bold">{fullPharmaceuticalForm}</span>
            </div>
            <div className="text-[8.5px] text-slate-700 mt-0.5 break-words whitespace-normal">
              {resolvedCommercialNames && (
                <>
                  Referência: <strong>{resolvedCommercialNames}</strong> ·{' '}
                </>
              )}
              Tipo de Uso: <strong>{fullRoute}</strong>
            </div>

            <div className="flex flex-wrap items-center gap-1 mt-1">
              {isBlueMaterialBin && (
                <span className="inline-flex items-center gap-1 bg-[#1D4ED8] text-white text-[7.5px] font-extrabold px-1.5 py-0.5">
                  CESTO AZUL · MATERIAL HOSPITALAR
                </span>
              )}
              {isBlackMaterialBin && (
                <span className="inline-flex items-center gap-1 bg-[#090D16] text-white text-[7.5px] font-extrabold px-1.5 py-0.5">
                  BIN PRETO · {medication.itemType?.toUpperCase() || 'ITEM'}
                </span>
              )}
              {medication.isHighAlert && (
                <span className="inline-flex items-center gap-1 bg-red-600 text-white text-[7.5px] font-extrabold px-1.5 py-0.5">
                  <MavHighAlertSignIcon className="w-3.5 h-3.5 p-[0.5px]" />{' '}
                  MEDICAMENTO DE ALTA VIGILÂNCIA
                </span>
              )}
              {medication.isControlled && (
                <span className="inline-flex items-center gap-1 bg-[#1E3A8A] text-white text-[7.5px] font-bold px-1.5 py-0.5">
                  <Lock className="w-2.5 h-2.5" /> PSICOTRÓPICO PORTARIA 344/98
                </span>
              )}
              {medication.isAntimicrobial && (
                <span className="inline-flex items-center gap-1 bg-[#FACC15] text-slate-950 text-[7.5px] font-bold px-1.5 py-0.5">
                  <ShieldAlert className="w-2.5 h-2.5" /> ANTIMICROBIANO
                </span>
              )}
              {medication.isThermolabile && (
                <span className="inline-flex items-center gap-1 bg-sky-600 text-white text-[7.5px] font-bold px-1.5 py-0.5">
                  <Snowflake className="w-2.5 h-2.5" /> TERMOLÁBIL 2°C A 8°C
                </span>
              )}
              {medication.isPhotosensitive && (
                <span className="inline-flex items-center gap-1 bg-amber-500 text-black text-[7.5px] font-bold px-1.5 py-0.5">
                  <SunDim className="w-2.5 h-2.5" /> FOTOSSENSÍVEL
                </span>
              )}
              {medication.isLasa && (
                <span className="inline-flex items-center gap-1 border border-black text-black text-[7.5px] font-bold px-1.5 py-0.5">
                  <Eye className="w-2.5 h-2.5" /> ALERTA LASA
                </span>
              )}
              {medication.isFallRisk && (
                <span className="inline-flex items-center gap-1 border border-slate-700 text-slate-900 text-[7.5px] font-bold px-1.5 py-0.5">
                  <Activity className="w-2.5 h-2.5" /> RISCO DE QUEDA
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-12 gap-2 my-1">
            <div className="col-span-6 bg-slate-50 border border-slate-300 p-1.5">
              <div className="text-[6.8px] font-bold uppercase text-slate-600 break-words whitespace-normal">
                Endereçamento Logístico · {medication.sector}
              </div>
              <div className="grid grid-cols-3 gap-1 mt-1 font-mono text-center">
                <div className="bg-white border border-slate-300 py-0.5 px-0.5">
                  <div className="text-[5.5px] text-slate-500">CORREDOR</div>
                  <div className="text-[8.5px] font-extrabold break-words whitespace-normal">
                    {medication.aisle}
                  </div>
                </div>
                <div className="bg-white border border-slate-300 py-0.5 px-0.5">
                  <div className="text-[5.5px] text-slate-500">PRATELEIRA</div>
                  <div className="text-[8.5px] font-extrabold break-words whitespace-normal">
                    {medication.shelf}
                  </div>
                </div>
                <div className="bg-white border border-slate-300 py-0.5 px-0.5">
                  <div className="text-[5.5px] text-slate-500">POSIÇÃO BIN</div>
                  <div className="text-[8.5px] font-extrabold break-words whitespace-normal">
                    {medication.binPosition}
                  </div>
                </div>
              </div>
            </div>

            <div className="col-span-6 bg-slate-50 border border-slate-300 p-1.5">
              <div className="text-[6.8px] font-bold uppercase text-slate-600">
                Parâmetros de Estoque Kanban (Unidades)
              </div>
              <div className="grid grid-cols-3 gap-1 mt-1 font-mono text-center tabular-nums">
                <div className="bg-white border border-slate-300 py-0.5 px-0.5">
                  <div className="text-[5.2px] text-slate-500">
                    ESTOQUE MÍNIMO
                  </div>
                  <div className="text-[9.5px] font-extrabold text-red-700">
                    {medication.stockMin}
                  </div>
                </div>
                <div className="bg-white border border-slate-300 py-0.5 px-0.5">
                  <div className="text-[5.2px] text-slate-500">
                    PONTO DE PEDIDO
                  </div>
                  <div className="text-[9.5px] font-extrabold text-amber-700">
                    {medication.reorderPoint}
                  </div>
                </div>
                <div className="bg-white border border-slate-300 py-0.5 px-0.5">
                  <div className="text-[5.2px] text-slate-500">
                    ESTOQUE MÁXIMO
                  </div>
                  <div className="text-[9.5px] font-extrabold text-emerald-800">
                    {medication.stockMax}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-end justify-between gap-2 pt-1 border-t border-slate-300">
            <div className="flex-1 min-w-0">
              {fullStorageNotes && (
                <div className="text-[7px] font-semibold text-slate-900 break-words whitespace-normal mb-0.5">
                  Observação: {fullStorageNotes}
                </div>
              )}
              <div className="font-mono text-[7px] leading-tight text-slate-800 break-words whitespace-normal tabular-nums">
                Lote: <strong>{medication.batch || '________'}</strong> ·
                Validade:{' '}
                <strong>{formatBrDate(medication.expirationDate)}</strong>
                {medication.ean ? ` · EAN: ${medication.ean}` : ''}
              </div>
            </div>

            {config.barcodeType === 'code128' && (
              <div className="w-36 shrink-0">
                <Code128Svg
                  value={
                    medication.batch
                      ? `${medication.code}-${medication.batch}`
                      : medication.code
                  }
                  height={20}
                  showText={true}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // 5. STANDARD BINS (Bins de Materiais Azul, Bins de Materiais Preto, Custom)
  //    Sizes: Pequeno (70x30mm), Médio (95x40mm), Grande (100x50mm), Custom
  // ============================================================================
  const isCompactBin = heightMm <= 34 || widthMm <= 75;
  const isLargeBin = heightMm >= 46;

  return (
    <div
      style={containerStyle}
      className={`physical-label-surface bg-white text-black overflow-hidden flex flex-col justify-between select-none box-border ${borderClass}`}
    >
      <div
        className={`px-2 py-1 flex flex-wrap items-center justify-between gap-1 text-[7.5px] font-bold leading-tight ${getHeaderStripeStyle()}`}
      >
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          {isBlueMaterialBin && (
            <span className="bg-white text-[#1D4ED8] px-1 py-0.2 font-extrabold text-[6.8px] shrink-0">
              CESTO AZUL
            </span>
          )}
          {isBlackMaterialBin && (
            <span className="bg-white text-[#090D16] px-1 py-0.2 font-extrabold text-[6.8px] shrink-0">
              BIN PRETO
            </span>
          )}
          <span className="font-mono font-extrabold break-words whitespace-normal">
            {medication.aisle} · {medication.shelf} · {medication.binPosition}
          </span>
          {!isCompactBin && (
            <span className="opacity-90 break-words whitespace-normal">
              ({medication.sector})
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1 shrink-0 font-mono">
          {medication.isHighAlert && (
            <span className="inline-flex items-center gap-0.5 bg-white text-red-700 px-1 py-0.2 font-extrabold text-[6.8px]">
              <MavHighAlertSignIcon className="w-3 h-3" />
              ALTA VIGILÂNCIA
            </span>
          )}
          {medication.isControlled && (
            <span className="bg-white text-blue-950 px-1 py-0.2 font-extrabold text-[6.8px]">
              PORTARIA 344/98
            </span>
          )}
          {medication.isAntimicrobial && (
            <span className="bg-white text-yellow-800 px-1 py-0.2 font-extrabold text-[6.8px]">
              ANTIMICROBIANO
            </span>
          )}
          {medication.isThermolabile && <span>❄ 2°C a 8°C</span>}
          <span>CURVA {medication.abcCurve}</span>
        </div>
      </div>

      <div className="p-1.5 flex-1 flex flex-col justify-between min-h-0">
        <div>
          {(trimmedCode || isControlledMedication) && (
            <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono font-extrabold text-slate-900 leading-none text-left mb-[1px]">
              {trimmedCode && <span>Código: {trimmedCode}</span>}
              {trimmedCode && isControlledMedication && <span>·</span>}
              {isControlledMedication && (
                <span className="text-[#991B1B] font-sans font-extrabold tracking-tight uppercase leading-none">
                  ⚠ CONTROLE ESPECIAL · {resolvedControlledList.toUpperCase()}
                </span>
              )}
            </div>
          )}
          <div className="flex items-start justify-between gap-1">
            <div
              className={`${
                isLargeBin
                  ? 'text-[13.5px]'
                  : isCompactBin
                  ? 'text-[10px]'
                  : 'text-[12px]'
              } font-black leading-[1.18] text-black text-left break-words whitespace-normal`}
            >
              <TallManText
                dcbName={
                  medication.itemType !== 'Material Hospitalar'
                    ? stripPharmaceuticalSaltsForBin(cleanDcb)
                    : cleanDcb
                }
                tallManName={
                  medication.itemType !== 'Material Hospitalar'
                    ? stripPharmaceuticalSaltsForBin(cleanDcb)
                    : cleanDcb
                }
                useTallMan={config.useTallMan}
              />
            </div>
          </div>

          <div
            className={`${
              isLargeBin
                ? 'text-[10.5px]'
                : isCompactBin
                ? 'text-[8.5px]'
                : 'text-[9.5px]'
            } font-extrabold text-slate-900 leading-tight mt-0.5 break-words whitespace-normal`}
          >
            {formattedDose}
            {formattedDose ? ' · ' : ''}
            <span className="font-semibold text-slate-700">
              {fullPharmaceuticalForm}
              {fullRoute ? ` (${fullRoute})` : ''}
            </span>
          </div>

          {(!isCompactBin ||
            isBlueMaterialBin ||
            isBlackMaterialBin ||
            medication.isHighAlert ||
            medication.isLasa) && (
            <div className="flex flex-wrap items-center gap-1 mt-1">
              {isBlueMaterialBin && (
                <span className="text-[6.2px] font-extrabold bg-blue-50 text-[#1D4ED8] border border-blue-300 px-1 py-0.2">
                  MATERIAL HOSPITALAR · CESTO AZUL
                </span>
              )}
              {isBlackMaterialBin && (
                <span className="text-[6.2px] font-extrabold bg-slate-900 text-white px-1 py-0.2">
                  BIN PRETO ·{' '}
                  {medication.itemType === 'Material Hospitalar'
                    ? 'MATERIAL HOSPITALAR'
                    : 'MEDICAMENTO'}
                </span>
              )}
              {medication.isHighAlert && (
                <span className="inline-flex items-center gap-1 text-[6.5px] font-extrabold bg-red-600 text-white px-1 py-0.2">
                  <MavHighAlertSignIcon className="w-3 h-3 p-[0.5px]" />{' '}
                  MEDICAMENTO DE ALTA VIGILÂNCIA
                </span>
              )}
              {medication.isAntimicrobial && (
                <span className="text-[6.5px] font-bold bg-[#FACC15] text-slate-950 px-1 py-0.2">
                  ANTIMICROBIANO
                </span>
              )}
              {medication.isControlled && (
                <span className="text-[6.5px] font-bold bg-[#1E3A8A] text-white px-1 py-0.2">
                  PSICOTRÓPICO PORTARIA 344/98
                </span>
              )}
              {medication.isPhotosensitive && (
                <span className="text-[6.5px] font-bold bg-amber-100 text-amber-900 border border-amber-400 px-1 py-0.2">
                  ☀ FOTOSSENSÍVEL
                </span>
              )}
              {medication.isThermolabile && (
                <span className="text-[6.5px] font-bold bg-sky-100 text-sky-900 border border-sky-400 px-1 py-0.2">
                  ❄ REFRIGERADO 2°C A 8°C
                </span>
              )}
              {medication.isLasa && (
                <span className="text-[6.5px] font-bold border border-black text-black px-1 py-0.2">
                  ALERTA LASA (TALL MAN)
                </span>
              )}
            </div>
          )}

          {isLargeBin && fullStorageNotes && (
            <div className="text-[7px] text-slate-700 mt-1 break-words whitespace-normal">
              Observação: {fullStorageNotes}
            </div>
          )}
        </div>

        <div className="flex items-end justify-between gap-2 pt-1 border-t border-slate-300">
          <div className="font-mono text-[6.5px] leading-tight tabular-nums flex-1 min-w-0 break-words whitespace-normal">
            {config.showKanbanMetrics && (
              <div className="flex flex-wrap items-center gap-1.5 font-bold text-black">
                <span>Estoque Mínimo: {medication.stockMin}</span>
                <span>·</span>
                <span>Ponto de Pedido: {medication.reorderPoint}</span>
                <span>·</span>
                <span>Estoque Máximo: {medication.stockMax}</span>
                <span>·</span>
                <span className="bg-slate-200 px-1">BIN {kanbanBin}</span>
              </div>
            )}
            <div className="text-[6.5px] text-slate-800 mt-0.5 break-words whitespace-normal">
              Lote: <strong>{medication.batch || '________'}</strong> ·
              Validade:{' '}
              <strong>{formatBrDate(medication.expirationDate)}</strong>
            </div>
          </div>

          {config.barcodeType === 'code128' && (
            <div className="shrink-0 w-24">
              <Code128Svg
                value={medication.code}
                height={isLargeBin ? 20 : 14}
                showText={!isCompactBin}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
