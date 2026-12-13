import {
  FractionationColorScheme,
  MedicationItem,
  WorkspaceCategoryTab,
} from '../types/label';
import { suggestTallManName } from '../data/hospitalCatalog';
import { resolveMaxDailyDose } from '../data/brazilianMaxDailyDose';

export const DEFAULT_GOOGLE_SHEETS_API_URL =
  'https://script.google.com/u/0/home/projects/1kbUAEE73qA9iXyY9QeI49wz-do640mFGwCWSBXDr2IP4exrZ5k0ERUIk/edit';

const STORAGE_KEY_URL = 'medbin_google_sheets_api_url_v1';
const STORAGE_KEY_HEADERS = 'medbin_google_sheets_headers_v1';

/**
 * Cabeçalhos padrão da 1ª linha da planilha (compatíveis com todos os campos de
 * medicamentos, materiais hospitalares, bins e fracionamento).
 */
export const DEFAULT_SHEET_HEADERS: string[] = [
  'id',
  'tabCategory',
  'itemType',
  'code',
  'ean',
  'dcbName',
  'tallManName',
  'commercialName',
  'concentration',
  'therapeuticClass',
  'pharmaceuticalForm',
  'route',
  'targetAudience',
  'maxDailyDose',
  'manufacturer',
  'batch',
  'expirationDate',
  'fractionationDate',
  'beyondUseDate',
  'fractionatedBy',
  'pharmacistName',
  'pharmacistCrf',
  'fractionationColor',
  'sector',
  'aisle',
  'shelf',
  'binPosition',
  'stockMin',
  'reorderPoint',
  'stockMax',
  'abcCurve',
  'xyzCurve',
  'kanbanBinNumber',
  'volumeMl',
  'storageNotes',
  'isHighAlert',
  'isControlled',
  'isThermolabile',
  'isPhotosensitive',
  'isLasa',
  'isFallRisk',
  'isAntimicrobial',
];

export const PORTUGUESE_SHEET_HEADERS: string[] = [
  'ID',
  'Aba_Coluna',
  'Tipo_Item',
  'Codigo',
  'EAN',
  'Medicamento_Material',
  'TallMan_ISMP',
  'Nome_Comercial',
  'Dose_Concentracao',
  'Classe',
  'Forma_Farmaceutica',
  'Tipo_Uso',
  'Publico',
  'Dose_Maxima_Diaria',
  'Fabricante',
  'Lote',
  'Validade',
  'Data_Fracionamento',
  'Validade_Fracionamento',
  'Responsavel_Fracionamento',
  'Farmaceutico',
  'CRF',
  'Cor_Etiqueta',
  'Setor',
  'Corredor',
  'Prateleira',
  'Posicao_Bin',
  'Estoque_Min',
  'Ponto_Pedido',
  'Estoque_Max',
  'Curva_ABC',
  'Curva_XYZ',
  'Bin_Kanban',
  'Volume_mL',
  'Observacoes',
  'MAV',
  'Portaria_344',
  'Termolabil',
  'Fotossensivel',
  'LASA',
  'Risco_Queda',
  'Antimicrobiano',
];

export function getSavedGoogleSheetsUrl(): string {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_URL);
    return saved && saved.trim() ? saved.trim() : DEFAULT_GOOGLE_SHEETS_API_URL;
  } catch {
    return DEFAULT_GOOGLE_SHEETS_API_URL;
  }
}

export function saveGoogleSheetsUrl(url: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_URL, url.trim());
  } catch {
    // ignore storage errors
  }
}

export function getSavedSheetHeaders(): string[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY_HEADERS);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return DEFAULT_SHEET_HEADERS;
}

export function saveSheetHeaders(headers: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_HEADERS, JSON.stringify(headers));
  } catch {
    // ignore
  }
}

/**
 * Normaliza o nome de uma coluna da planilha (sem acentos, minúsculo e sem espaços/símbolos)
 * para identificar a qual propriedade de MedicationItem ela corresponde.
 */
function normalizeKey(key: string): string {
  return key
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

type CanonicalField = keyof Omit<MedicationItem, '_row' | '_rawSheetData'>;

const HEADER_TO_FIELD_MAP: Record<string, CanonicalField> = {
  id: 'id',
  iditem: 'id',
  tabcategory: 'tabCategory',
  aba: 'tabCategory',
  abacoluna: 'tabCategory',
  coluna: 'tabCategory',
  tipobin: 'tabCategory',
  cesto: 'tabCategory',
  itemtype: 'itemType',
  tipo: 'itemType',
  tipoitem: 'itemType',
  tiporegistro: 'itemType',
  categoria: 'itemType',
  code: 'code',
  codigo: 'code',
  codigomvtasy: 'code',
  codigohospitalar: 'code',
  cod: 'code',
  ean: 'ean',
  gtin: 'ean',
  ean13: 'ean',
  codigobarras: 'ean',
  dcbname: 'dcbName',
  dcb: 'dcbName',
  medicamento: 'dcbName',
  material: 'dcbName',
  medicamentomaterial: 'dcbName',
  nome: 'dcbName',
  descricao: 'dcbName',
  principioativo: 'dcbName',
  insumo: 'dcbName',
  tallmanname: 'tallManName',
  tallman: 'tallManName',
  tallmanismp: 'tallManName',
  grafiatallman: 'tallManName',
  commercialname: 'commercialName',
  nomecomercial: 'commercialName',
  referencia: 'commercialName',
  marca: 'commercialName',
  concentration: 'concentration',
  concentracao: 'concentration',
  dose: 'concentration',
  doseconcentracao: 'concentration',
  dosagem: 'concentration',
  medida: 'concentration',
  calibre: 'concentration',
  therapeuticclass: 'therapeuticClass',
  classe: 'therapeuticClass',
  classeterapeutica: 'therapeuticClass',
  grupo: 'therapeuticClass',
  pharmaceuticalform: 'pharmaceuticalForm',
  forma: 'pharmaceuticalForm',
  formafarmaceutica: 'pharmaceuticalForm',
  apresentacao: 'pharmaceuticalForm',
  route: 'route',
  via: 'route',
  tipouso: 'route',
  tipodeuso: 'route',
  uso: 'route',
  viaadministracao: 'route',
  targetaudience: 'targetAudience',
  publico: 'targetAudience',
  publicoalvo: 'targetAudience',
  usoadultooupediatrico: 'targetAudience',
  faixaetaria: 'targetAudience',
  maxdailydose: 'maxDailyDose',
  dosemaximadiaria: 'maxDailyDose',
  dosemaxima: 'maxDailyDose',
  dosemaxdiaria: 'maxDailyDose',
  manufacturer: 'manufacturer',
  fabricante: 'manufacturer',
  laboratorio: 'manufacturer',
  fornecedor: 'manufacturer',
  batch: 'batch',
  lote: 'batch',
  numlote: 'batch',
  expirationdate: 'expirationDate',
  validade: 'expirationDate',
  datavalidade: 'expirationDate',
  vencimento: 'expirationDate',
  fractionationdate: 'fractionationDate',
  datafracionamento: 'fractionationDate',
  fracionadoem: 'fractionationDate',
  beyonduseDate: 'beyondUseDate',
  beyonausedate: 'beyondUseDate',
  validadefracionamento: 'beyondUseDate',
  validadeposfracionamento: 'beyondUseDate',
  fractionatedby: 'fractionatedBy',
  responsavel: 'fractionatedBy',
  responsavelfracionamento: 'fractionatedBy',
  responsavelpelofracionamento: 'fractionatedBy',
  respfrac: 'fractionatedBy',
  operador: 'fractionatedBy',
  pharmacistname: 'pharmacistName',
  farmaceutico: 'pharmacistName',
  farmaceuticoresponsavel: 'pharmacistName',
  rt: 'pharmacistName',
  pharmacistcrf: 'pharmacistCrf',
  crf: 'pharmacistCrf',
  registrocrf: 'pharmacistCrf',
  fractionationcolor: 'fractionationColor',
  cor: 'fractionationColor',
  coretiqueta: 'fractionationColor',
  corfracionamento: 'fractionationColor',
  sector: 'sector',
  setor: 'sector',
  setorhospitalar: 'sector',
  unidade: 'sector',
  aisle: 'aisle',
  corredor: 'aisle',
  armario: 'aisle',
  shelf: 'shelf',
  prateleira: 'shelf',
  gaveta: 'shelf',
  binposition: 'binPosition',
  bin: 'binPosition',
  posicaobin: 'binPosition',
  endereco: 'binPosition',
  stockmin: 'stockMin',
  estoquemin: 'stockMin',
  estoqueminimo: 'stockMin',
  minimo: 'stockMin',
  reorderpoint: 'reorderPoint',
  pontopedido: 'reorderPoint',
  pp: 'reorderPoint',
  stockmax: 'stockMax',
  estoquemax: 'stockMax',
  estoquemaximo: 'stockMax',
  maximo: 'stockMax',
  abccurve: 'abcCurve',
  curvaabc: 'abcCurve',
  abc: 'abcCurve',
  xyzcurve: 'xyzCurve',
  curvaxyz: 'xyzCurve',
  xyz: 'xyzCurve',
  kanbanbinnumber: 'kanbanBinNumber',
  binkanban: 'kanbanBinNumber',
  numerobin: 'kanbanBinNumber',
  volumeml: 'volumeMl',
  volume: 'volumeMl',
  storagenotes: 'storageNotes',
  observacoes: 'storageNotes',
  conservacao: 'storageNotes',
  notas: 'storageNotes',
  ishighalert: 'isHighAlert',
  mav: 'isHighAlert',
  altavigilancia: 'isHighAlert',
  iscontrolled: 'isControlled',
  controlado: 'isControlled',
  portaria344: 'isControlled',
  psicotropico: 'isControlled',
  isthermolabile: 'isThermolabile',
  termolabil: 'isThermolabile',
  refrigerado: 'isThermolabile',
  isphotosensitive: 'isPhotosensitive',
  fotossensivel: 'isPhotosensitive',
  islasa: 'isLasa',
  lasa: 'isLasa',
  isfallrisk: 'isFallRisk',
  riscoqueda: 'isFallRisk',
  isantimicrobial: 'isAntimicrobial',
  antimicrobiano: 'isAntimicrobial',
  antibiotico: 'isAntimicrobial',
};

function parseBooleanValue(val: unknown): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val !== 0;
  if (typeof val === 'string') {
    const clean = val.trim().toUpperCase();
    return (
      clean === 'TRUE' ||
      clean === 'SIM' ||
      clean === 'S' ||
      clean === '1' ||
      clean === 'YES' ||
      clean === 'VERDADEIRO'
    );
  }
  return false;
}

function parseDateValue(val: unknown, fallback: string): string {
  if (!val) return fallback;
  const str = String(val).trim();
  if (!str) return fallback;
  // Already YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  // ISO timestamp e.g. 2027-12-31T00:00:00.000Z
  if (/^\d{4}-\d{2}-\d{2}T/.test(str)) return str.slice(0, 10);
  // DD/MM/YYYY
  const brMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  }
  return str;
}

/**
 * Converte uma linha retornada pelo GET do Google Sheets em um MedicationItem completo,
 * preservando `_row` (linha da planilha) e `_rawSheetData`.
 */
export function parseSheetRowToMedication(
  rowObj: Record<string, unknown>,
  index: number
): MedicationItem {
  const mapped: Partial<MedicationItem> = {};

  for (const [rawKey, rawVal] of Object.entries(rowObj)) {
    if (rawKey === '_row') continue;
    const norm = normalizeKey(rawKey);
    const canonicalField = HEADER_TO_FIELD_MAP[norm];
    if (!canonicalField) continue;

    switch (canonicalField) {
      case 'stockMin':
      case 'reorderPoint':
      case 'stockMax':
        mapped[canonicalField] = Number(rawVal) || 0;
        break;
      case 'kanbanBinNumber':
        mapped.kanbanBinNumber = Number(rawVal) === 2 ? 2 : 1;
        break;
      case 'abcCurve': {
        const v = String(rawVal || 'A').trim().toUpperCase();
        mapped.abcCurve = v === 'B' || v === 'C' ? v : 'A';
        break;
      }
      case 'xyzCurve': {
        const v = String(rawVal || 'Z').trim().toUpperCase();
        mapped.xyzCurve = v === 'X' || v === 'Y' ? v : 'Z';
        break;
      }
      case 'isHighAlert':
      case 'isControlled':
      case 'isThermolabile':
      case 'isPhotosensitive':
      case 'isLasa':
      case 'isFallRisk':
      case 'isAntimicrobial':
        mapped[canonicalField] = parseBooleanValue(rawVal);
        break;
      case 'expirationDate':
      case 'fractionationDate':
      case 'beyondUseDate':
        mapped[canonicalField] = parseDateValue(rawVal, '');
        break;
      case 'itemType': {
        const v = String(rawVal || '').toLowerCase();
        mapped.itemType = v.includes('mat')
          ? 'Material Hospitalar'
          : 'Medicamento';
        break;
      }
      case 'tabCategory': {
        const v = String(rawVal || '').toLowerCase();
        if (v.includes('azul')) {
          mapped.tabCategory = 'bins_materiais_azul';
        } else if (v.includes('preto')) {
          mapped.tabCategory = 'bins_materiais_preto';
        } else if (v.includes('bin')) {
          mapped.tabCategory = 'bins_medicamentos';
        } else {
          mapped.tabCategory = 'fracionamento';
        }
        break;
      }
      case 'fractionationColor':
        mapped.fractionationColor = (String(rawVal || 'auto') ||
          'auto') as FractionationColorScheme;
        break;
      default:
        (mapped as Record<string, unknown>)[canonicalField] =
          rawVal !== undefined && rawVal !== null ? String(rawVal) : '';
    }
  }

  const rowNumber =
    rowObj._row !== undefined && rowObj._row !== null
      ? Number(rowObj._row)
      : undefined;

  const dcbName = mapped.dcbName || `Item da Planilha #${rowNumber || index + 1}`;
  const inferredTab: WorkspaceCategoryTab =
    mapped.tabCategory ||
    (mapped.itemType === 'Material Hospitalar'
      ? 'bins_materiais_azul'
      : 'fracionamento');

  return {
    id: mapped.id || `sheet-row-${rowNumber || index + 1}-${Date.now()}`,
    _row: !Number.isNaN(rowNumber) ? rowNumber : undefined,
    tabCategory: inferredTab,
    itemType: mapped.itemType || 'Medicamento',
    code: mapped.code || `ITEM-00${rowNumber || index + 1}`,
    ean: mapped.ean || '7890000000000',
    dcbName,
    tallManName: mapped.tallManName || suggestTallManName(dcbName),
    commercialName: mapped.commercialName || dcbName,
    concentration: mapped.concentration || 'Dose Padrão',
    therapeuticClass: mapped.therapeuticClass || 'Geral',
    pharmaceuticalForm: mapped.pharmaceuticalForm || 'Comprimido Simples',
    route: mapped.route || 'Uso Oral',
    targetAudience: mapped.targetAudience || 'Uso Adulto e Pediátrico',
    maxDailyDose:
      mapped.maxDailyDose ||
      resolveMaxDailyDose(
        dcbName,
        mapped.route || 'Uso Oral',
        mapped.targetAudience || 'Uso Adulto e Pediátrico',
        mapped.itemType || 'Medicamento'
      ),
    manufacturer: mapped.manufacturer || 'Laboratório',
    batch: mapped.batch || 'LOTE-01',
    expirationDate: mapped.expirationDate || '2027-12-31',
    fractionationDate:
      mapped.fractionationDate || new Date().toISOString().slice(0, 10),
    beyondUseDate: mapped.beyondUseDate || '2027-06-30',
    fractionatedBy: mapped.fractionatedBy || 'Equipe de Farmácia',
    pharmacistName: mapped.pharmacistName || 'Farm. Responsável',
    pharmacistCrf: mapped.pharmacistCrf || 'CRF-SP',
    fractionationColor: mapped.fractionationColor,
    sector: mapped.sector || 'Farmácia Central',
    aisle: mapped.aisle || 'COR-A',
    shelf: mapped.shelf || 'PRAT-01',
    binPosition: mapped.binPosition || `BIN-0${index + 1}`,
    stockMin: mapped.stockMin ?? 20,
    reorderPoint: mapped.reorderPoint ?? 50,
    stockMax: mapped.stockMax ?? 150,
    abcCurve: mapped.abcCurve || 'A',
    xyzCurve: mapped.xyzCurve || 'Z',
    kanbanBinNumber: mapped.kanbanBinNumber || 1,
    volumeMl: mapped.volumeMl || '',
    storageNotes: mapped.storageNotes || '',
    isHighAlert: mapped.isHighAlert ?? false,
    isControlled: mapped.isControlled ?? false,
    isThermolabile: mapped.isThermolabile ?? false,
    isPhotosensitive: mapped.isPhotosensitive ?? false,
    isLasa: mapped.isLasa ?? false,
    isFallRisk: mapped.isFallRisk ?? false,
    isAntimicrobial: mapped.isAntimicrobial ?? false,
    _rawSheetData: { ...rowObj },
  };
}

/**
 * Converte um MedicationItem para o objeto `data` cujas chaves correspondem
 * exatamente aos cabeçalhos da primeira linha da planilha (`headers`).
 */
export function serializeMedicationToSheetData(
  item: MedicationItem,
  headers: string[]
): Record<string, unknown> {
  const activeHeaders =
    headers && headers.length > 0 ? headers : DEFAULT_SHEET_HEADERS;

  const data: Record<string, unknown> = {};

  // Se o item veio da planilha e tem colunas extras, começamos preservando os valores originais
  if (item._rawSheetData) {
    for (const h of activeHeaders) {
      if (h !== '_row' && item._rawSheetData[h] !== undefined) {
        data[h] = item._rawSheetData[h];
      }
    }
  }

  for (const headerName of activeHeaders) {
    if (headerName === '_row') continue;
    const norm = normalizeKey(headerName);
    const canonicalField = HEADER_TO_FIELD_MAP[norm];

    if (canonicalField) {
      const value = item[canonicalField];
      // Se o cabeçalho na planilha for em português (ex: MAV, Portaria_344), mantemos booleano ou string compatível
      data[headerName] = value ?? '';
    } else if (data[headerName] === undefined) {
      data[headerName] = '';
    }
  }

  return data;
}

export interface SheetFetchResult {
  items: MedicationItem[];
  detectedHeaders: string[];
}

/**
 * 1. Ao carregar o app, faz uma requisição GET nessa URL para buscar e exibir os dados existentes
 * (cada item retorna o campo `_row` indicando a linha da planilha).
 */
export async function fetchMedicationsFromGoogleSheet(
  apiUrl: string
): Promise<SheetFetchResult> {
  const response = await fetch(apiUrl, {
    method: 'GET',
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(
      `Falha ao buscar planilha (HTTP ${response.status} ${response.statusText})`
    );
  }

  const text = await response.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
      throw new Error(
        'A URL respondeu com HTML em vez de JSON. Verifique se a URL termina em /exec (Implantação do App da Web no Google Apps Script com acesso "Qualquer pessoa").'
      );
    }
    throw new Error('Resposta inválida da planilha (não é um JSON válido).');
  }

  let rawRows: Record<string, unknown>[] = [];
  let explicitHeaders: string[] = [];

  if (Array.isArray(parsed)) {
    rawRows = parsed as Record<string, unknown>[];
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (Array.isArray(obj.data)) {
      rawRows = obj.data as Record<string, unknown>[];
    } else if (Array.isArray(obj.items)) {
      rawRows = obj.items as Record<string, unknown>[];
    } else if (Array.isArray(obj.records)) {
      rawRows = obj.records as Record<string, unknown>[];
    } else if (Array.isArray(obj.rows)) {
      rawRows = obj.rows as Record<string, unknown>[];
    }
    if (Array.isArray(obj.headers)) {
      explicitHeaders = (obj.headers as unknown[]).map(String);
    }
  }

  // Detecta exatamente os nomes das colunas da 1ª linha da planilha a partir dos objetos retornados
  const detectedHeadersSet = new Set<string>(explicitHeaders);
  rawRows.forEach((row) => {
    if (row && typeof row === 'object') {
      Object.keys(row).forEach((k) => {
        if (k !== '_row') {
          detectedHeadersSet.add(k);
        }
      });
    }
  });

  const detectedHeaders = Array.from(detectedHeadersSet);

  const items = rawRows
    .filter((r) => r && typeof r === 'object')
    .map((r, idx) => parseSheetRowToMedication(r, idx));

  return {
    items,
    detectedHeaders,
  };
}

export interface SheetSaveResponse {
  success: boolean;
  row?: number;
  rawResponse?: unknown;
}

/**
 * 2. Para adicionar um novo registro, envia um POST (com Content-Type: text/plain;charset=utf-8
 * para evitar bloqueio de CORS) no formato {"action": "add", "data": { ...colunas... }}.
 *
 * 3. Para editar um registro existente, envia um POST no formato
 * {"action": "update", "row": item._row, "data": { ...colunas... }}.
 */
export async function saveMedicationToGoogleSheet(
  apiUrl: string,
  item: MedicationItem,
  sheetHeaders: string[],
  forceAction?: 'add' | 'update'
): Promise<SheetSaveResponse> {
  const action: 'add' | 'update' =
    forceAction || (typeof item._row === 'number' && item._row >= 2 ? 'update' : 'add');

  const dataPayload = serializeMedicationToSheetData(item, sheetHeaders);

  const bodyPayload =
    action === 'update'
      ? {
          action: 'update',
          row: item._row,
          data: dataPayload,
        }
      : {
          action: 'add',
          data: dataPayload,
        };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(bodyPayload),
    redirect: 'follow',
  });

  if (!response.ok) {
    throw new Error(
      `Erro HTTP ${response.status} ao enviar POST (${action}) para a planilha.`
    );
  }

  const text = await response.text();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(text);
  } catch {
    if (text.trim().startsWith('<!DOCTYPE') || text.trim().startsWith('<html')) {
      throw new Error(
        'A URL respondeu com HTML em vez de confirmar o salvamento. Certifique-se de usar a URL /exec do Web App implantado no Apps Script.'
      );
    }
  }

  let returnedRow = item._row;
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj._row === 'number') returnedRow = obj._row;
    else if (typeof obj.row === 'number') returnedRow = obj.row;
    else if (
      obj.data &&
      typeof obj.data === 'object' &&
      typeof (obj.data as Record<string, unknown>)._row === 'number'
    ) {
      returnedRow = (obj.data as Record<string, unknown>)._row as number;
    }
  }

  return {
    success: true,
    row: returnedRow,
    rawResponse: parsed,
  };
}
