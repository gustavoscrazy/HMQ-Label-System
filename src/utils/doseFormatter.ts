/**
 * Formata concentrações/doses líquidas e injetáveis no padrão hospitalar:
 *   <DOSE TOTAL>/<VOLUME>mL (<DOSE POR mL>/mL)
 * Exemplo:
 *   "10mg/2,5ml" -> "10 mg/2,5 mL (4 mg/mL)"
 *   "50 mg/mL (150 mg/3 mL)" -> "150 mg/3 mL (50 mg/mL)"
 *   "80 mg/mL — 1,5 mL (120 mg)" -> "120 mg/1,5 mL (80 mg/mL)"
 *   "0,5% (5 mg/mL) — 20 mL" -> "100 mg/20 mL (5 mg/mL)"
 *
 * Para sólidos (comprimidos, cápsulas, pós sem volume) ou materiais hospitalares,
 * preserva o texto original sem alterações.
 */

function parseBrNumber(raw: string): number {
  const cleaned = raw.trim();
  // Se tiver ponto como separador de milhar (ex: 1.000 ou 25.000,5)
  if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(cleaned)) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  return Number(cleaned.replace(',', '.'));
}

function formatBrNumber(value: number): string {
  if (!Number.isFinite(value)) return '';
  // Evita ruído de ponto flutuante (ex: 0.30000000000000004)
  const rounded = Math.round(value * 1000) / 1000;
  const isInt = Math.abs(rounded - Math.round(rounded)) < 1e-6;

  if (isInt) {
    const intVal = Math.round(rounded);
    if (intVal >= 1000) {
      return intVal.toLocaleString('pt-BR');
    }
    return String(intVal);
  }

  // Até 2 casas decimais (ou 3 se for menor que 0,1)
  const decimals = Math.abs(rounded) < 0.1 ? 3 : 2;
  const fixed = Number(rounded.toFixed(decimals));
  return fixed.toLocaleString('pt-BR', {
    maximumFractionDigits: decimals,
  });
}

function normalizeUnit(unit: string): string {
  const lower = unit.trim().toLowerCase();
  if (lower === 'mg') return 'mg';
  if (lower === 'mcg' || lower === 'µg') return 'mcg';
  if (lower === 'g' || lower === 'gr') return 'g';
  if (lower === 'ui') return 'UI';
  if (lower === 'u') return 'U';
  if (lower === 'meq') return 'mEq';
  if (lower === 'mmol') return 'mmol';
  return unit.trim();
}

function formatMassAndPerMl(
  totalVal: number,
  totalUnitRaw: string,
  volMl: number,
  perMlValOverride?: number,
  perMlUnitOverride?: string
): string {
  const totalUnit = normalizeUnit(totalUnitRaw);
  let displayTotalVal = totalVal;
  let displayTotalUnit = totalUnit;

  // Converte doses muito grandes em mg (>= 5.000 mg) para g se exato/limpo
  if (displayTotalUnit === 'mg' && displayTotalVal >= 2000 && displayTotalVal % 500 === 0) {
    displayTotalVal = displayTotalVal / 1000;
    displayTotalUnit = 'g';
  }

  let perMlVal =
    typeof perMlValOverride === 'number' && Number.isFinite(perMlValOverride)
      ? perMlValOverride
      : totalVal / volMl;
  let perMlUnit = perMlUnitOverride
    ? normalizeUnit(perMlUnitOverride)
    : totalUnit;

  // Se a dose por mL estiver em g e for < 1 g/mL, expressa em mg/mL (padrão clínico)
  if (perMlUnit === 'g' && perMlVal > 0 && perMlVal < 1) {
    perMlVal = perMlVal * 1000;
    perMlUnit = 'mg';
  }

  return `${formatBrNumber(displayTotalVal)} ${displayTotalUnit}/${formatBrNumber(
    volMl
  )} mL (${formatBrNumber(perMlVal)} ${perMlUnit}/mL)`;
}

const NUM_RE = '(\\d{1,3}(?:\\.\\d{3})*(?:,\\d+)?|\\d+(?:[.,]\\d+)?)';
const UNIT_RE = '(mg|mcg|µg|g|UI|U|mEq|mmol)';

export function formatDoseTotalAndPerMl(
  concentration: string,
  volumeMl?: string
): string {
  const raw = (concentration || '').trim();
  if (!raw) return '';

  // Não alterar combinações multi-componentes com '+' na mesma expressão de dose (exceto + Diluente ou + Glicose)
  // Ex: "B1 8mg + B2 2mg..." ou "25 mg/mL + 5 mg/mL"
  const hasMultiPlus =
    raw.includes('+') &&
    !/\+\s*diluente/i.test(raw) &&
    !/\+\s*glicose/i.test(raw);
  if (hasMultiPlus) {
    return raw;
  }

  // 1. Já está no formato "TOTAL UNIT / VOL mL (PER_ML UNIT/mL)" -> apenas padroniza
  const alreadyBothRe = new RegExp(
    `^${NUM_RE}\\s*${UNIT_RE}\\s*/\\s*${NUM_RE}\\s*m[lL]\\s*\\(\\s*${NUM_RE}\\s*${UNIT_RE}\\s*/\\s*m[lL]\\s*\\)$`,
    'i'
  );
  const alreadyBoth = raw.match(alreadyBothRe);
  if (alreadyBoth) {
    const totalVal = parseBrNumber(alreadyBoth[1]);
    const totalUnit = normalizeUnit(alreadyBoth[2]);
    const volVal = parseBrNumber(alreadyBoth[3]);
    const perMlVal = parseBrNumber(alreadyBoth[4]);
    const perMlUnit = normalizeUnit(alreadyBoth[5]);
    if (volVal > 0) {
      return `${formatBrNumber(totalVal)} ${totalUnit}/${formatBrNumber(
        volVal
      )} mL (${formatBrNumber(perMlVal)} ${perMlUnit}/mL)`;
    }
  }

  // 2. Ordem invertida: "PER_ML UNIT/mL (TOTAL UNIT / VOL mL)"
  // Ex: "50 mg/mL (150 mg/3 mL)", "2 mg/mL (200 mg / 100 mL)", "5.000 UI/mL (25.000 UI / 5 mL)"
  const invertedRe = new RegExp(
    `^${NUM_RE}\\s*${UNIT_RE}\\s*/\\s*m[lL]\\s*\\(\\s*${NUM_RE}\\s*${UNIT_RE}\\s*/\\s*${NUM_RE}\\s*m[lL]\\s*\\)$`,
    'i'
  );
  const inverted = raw.match(invertedRe);
  if (inverted) {
    const perMlVal = parseBrNumber(inverted[1]);
    const perMlUnit = normalizeUnit(inverted[2]);
    const totalVal = parseBrNumber(inverted[3]);
    const totalUnit = normalizeUnit(inverted[4]);
    const volVal = parseBrNumber(inverted[5]);
    if (volVal > 0) {
      return `${formatBrNumber(totalVal)} ${totalUnit}/${formatBrNumber(
        volVal
      )} mL (${formatBrNumber(perMlVal)} ${perMlUnit}/mL)`;
    }
  }

  // 3. Formato "TOTAL UNIT / VOL mL" sem dose por mL (com ou sem sufixo como "+ Glicose 8%" ou "(0,5%)")
  // Ex: "10mg/2,5ml", "25 mg/5 mL", "20 mg/0,2 mL", "20 mg/4 mL (0,5%) + Glicose 8%"
  const totalOverVolRe = new RegExp(
    `^${NUM_RE}\\s*${UNIT_RE}\\s*/\\s*${NUM_RE}\\s*m[lL](.*)$`,
    'i'
  );
  const totalOverVol = raw.match(totalOverVolRe);
  if (totalOverVol) {
    const totalVal = parseBrNumber(totalOverVol[1]);
    const unit = normalizeUnit(totalOverVol[2]);
    const volVal = parseBrNumber(totalOverVol[3]);
    const tail = (totalOverVol[4] || '').trim();
    if (volVal > 0 && totalVal > 0) {
      const base = formatMassAndPerMl(totalVal, unit, volVal);
      if (tail && /\+\s*glicose/i.test(tail)) {
        const glucoseMatch = tail.match(/\+\s*glicose.*$/i);
        return glucoseMatch ? `${base} ${glucoseMatch[0].trim()}` : base;
      }
      return base;
    }
  }

  // 4. Formato "TOTAL UNIT + Diluente VOL mL" (ex: "40 mg + Diluente 10 mL")
  const withDiluentRe = new RegExp(
    `^${NUM_RE}\\s*${UNIT_RE}\\s*\\+\\s*diluente\\s*${NUM_RE}\\s*m[lL]$`,
    'i'
  );
  const withDiluent = raw.match(withDiluentRe);
  if (withDiluent) {
    const totalVal = parseBrNumber(withDiluent[1]);
    const unit = normalizeUnit(withDiluent[2]);
    const volVal = parseBrNumber(withDiluent[3]);
    if (volVal > 0 && totalVal > 0) {
      return formatMassAndPerMl(totalVal, unit, volVal);
    }
  }

  // 5. Contém "PER_ML UNIT/mL" + volume em mL em algum ponto da string (ou no campo volumeMl)
  // Ex: "80 mg/mL — 1,5 mL (120 mg)", "0,25 mg/mL (1 mL)", "100 UI/mL — Frasco 10 mL",
  //     "0,5% (5 mg/mL) — 20 mL", "10% (100 mg/mL) — 10 mL", "8,4% (1 mEq/mL) — 10 mL"
  const perMlMatchRe = new RegExp(`${NUM_RE}\\s*${UNIT_RE}\\s*/\\s*m[lL]`, 'i');
  const perMlMatch = raw.match(perMlMatchRe);
  if (perMlMatch) {
    const perMlVal = parseBrNumber(perMlMatch[1]);
    const unit = normalizeUnit(perMlMatch[2]);

    // Remove o trecho "X unit/mL" para encontrar o volume em mL sem confundir com "/mL"
    const withoutPerMl = raw.replace(perMlMatchRe, ' ');
    const volMatchRe = new RegExp(`${NUM_RE}\\s*m[lL](?!\\s*/)`, 'i');
    const volMatch =
      withoutPerMl.match(volMatchRe) ||
      (volumeMl ? volumeMl.match(volMatchRe) : null);

    if (volMatch && perMlVal > 0) {
      const volVal = parseBrNumber(volMatch[1]);
      if (volVal > 0) {
        const totalVal = perMlVal * volVal;
        return formatMassAndPerMl(totalVal, unit, volVal, perMlVal, unit);
      }
    }
  }

  return raw;
}
