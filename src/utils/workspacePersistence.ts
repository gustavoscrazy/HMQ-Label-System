import { MedicationItem } from '../types/label';

const VARIABLE_FIELDS_KEY = 'hmq_label_variable_fields_v1';

const LEGACY_PERSISTENCE_KEYS = [
  'hmq_med_overrides_v1',
  'hmq_custom_meds_v1',
  'hmq_deleted_med_ids_v1',
  'hmq_print_queue_v1',
  'hmq_workspace_state_v1',
  'medbin_google_sheets_api_url_v1',
  'medbin_google_sheets_headers_v1',
] as const;

const REMOVED_MEDICATION_CODES = new Set<string>(['1616']);

export interface SavedVariableFields {
  batch?: string;
  expirationDate?: string;
  fractionatedBy?: string;
}

type SavedVariableFieldsMap = Record<string, SavedVariableFields>;

let variableFieldsCache: SavedVariableFieldsMap | null = null;
let saveTimer: number | null = null;

function safeReadVariableFields(): SavedVariableFieldsMap {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(VARIABLE_FIELDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SavedVariableFieldsMap) : {};
  } catch {
    return {};
  }
}

function safeWriteVariableFields(data: SavedVariableFieldsMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VARIABLE_FIELDS_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota or privacy-mode errors
  }
}

export function flushSavedVariableFields(): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
    saveTimer = null;
    if (variableFieldsCache) {
      safeWriteVariableFields(variableFieldsCache);
    }
  }
}

export function clearLegacySessionStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const key of LEGACY_PERSISTENCE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // ignore storage errors
  }
}

function loadVariableFieldsMap(): SavedVariableFieldsMap {
  if (variableFieldsCache !== null) {
    return variableFieldsCache;
  }
  variableFieldsCache = safeReadVariableFields();
  return variableFieldsCache;
}

export function saveMedicationVariableFields(
  id: string,
  partial: Partial<MedicationItem>
): void {
  const hasBatch = 'batch' in partial;
  const hasExpirationDate = 'expirationDate' in partial;
  const hasFractionatedBy = 'fractionatedBy' in partial;

  if (!hasBatch && !hasExpirationDate && !hasFractionatedBy) {
    return;
  }

  const current = loadVariableFieldsMap();
  const nextEntry: SavedVariableFields = { ...(current[id] || {}) };

  if (hasBatch) nextEntry.batch = partial.batch ?? '';
  if (hasExpirationDate) nextEntry.expirationDate = partial.expirationDate ?? '';
  if (hasFractionatedBy) nextEntry.fractionatedBy = partial.fractionatedBy ?? '';

  if (
    !nextEntry.batch &&
    !nextEntry.expirationDate &&
    !nextEntry.fractionatedBy
  ) {
    delete current[id];
  } else {
    current[id] = nextEntry;
  }

  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    if (variableFieldsCache) {
      safeWriteVariableFields(variableFieldsCache);
    }
  }, 200);
}

export function applySavedVariableFields(
  items: MedicationItem[]
): MedicationItem[] {
  const savedMap = loadVariableFieldsMap();
  return items
    .filter((item) => !REMOVED_MEDICATION_CODES.has((item.code || '').trim()))
    .map((item) => {
      const saved = savedMap[item.id];
      if (!saved) return item;
      return {
        ...item,
        ...(saved.batch !== undefined ? { batch: saved.batch } : {}),
        ...(saved.expirationDate !== undefined
          ? { expirationDate: saved.expirationDate }
          : {}),
        ...(saved.fractionatedBy !== undefined
          ? { fractionatedBy: saved.fractionatedBy }
          : {}),
      };
    });
}
