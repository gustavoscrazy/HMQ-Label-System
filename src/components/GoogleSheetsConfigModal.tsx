import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  RefreshCw,
  AlertCircle,
  Table,
  CloudUpload,
  Link2,
} from 'lucide-react';
import {
  DEFAULT_GOOGLE_SHEETS_API_URL,
  DEFAULT_SHEET_HEADERS,
  PORTUGUESE_SHEET_HEADERS,
} from '../services/googleSheetsService';

interface GoogleSheetsConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiUrl: string;
  onSaveApiUrl: (newUrl: string) => void;
  sheetHeaders: string[];
  onSaveSheetHeaders: (headers: string[]) => void;
  syncStatus: 'idle' | 'loading' | 'saving' | 'synced' | 'error';
  lastSyncError: string | null;
  lastSyncedAt: string | null;
  onFetchFromSheet: () => Promise<void>;
  onSyncAllToSheet: () => Promise<void>;
  totalMedicationsCount: number;
  syncedRowsCount: number;
}

export const GoogleSheetsConfigModal: React.FC<GoogleSheetsConfigModalProps> = ({
  isOpen,
  onClose,
  apiUrl,
  onSaveApiUrl,
  sheetHeaders,
  onSaveSheetHeaders,
  syncStatus,
  lastSyncError,
  lastSyncedAt,
  onFetchFromSheet,
  onSyncAllToSheet,
  totalMedicationsCount,
  syncedRowsCount,
}) => {
  const [urlInput, setUrlInput] = useState(apiUrl);
  const [headersInput, setHeadersInput] = useState(sheetHeaders.join(', '));
  const [copiedTabHeaders, setCopiedTabHeaders] = useState(false);
  const [copiedAppsScript, setCopiedAppsScript] = useState(false);

  if (!isOpen) return null;

  const isEditUrl = urlInput.includes('/edit') && !urlInput.includes('/exec');

  const handleApplyConfig = () => {
    const cleanedUrl = urlInput.trim() || DEFAULT_GOOGLE_SHEETS_API_URL;
    const parsedHeaders = headersInput
      .split(/[,;\t\n]+/)
      .map((h) => h.trim())
      .filter((h) => h && h !== '_row');

    onSaveApiUrl(cleanedUrl);
    if (parsedHeaders.length > 0) {
      onSaveSheetHeaders(parsedHeaders);
    }
    onClose();
  };

  const handleCopyRow1ForSheets = () => {
    const currentHeaders = headersInput
      .split(/[,;\t\n]+/)
      .map((h) => h.trim())
      .filter((h) => h && h !== '_row');
    const tabSeparated = currentHeaders.join('\t');
    navigator.clipboard.writeText(tabSeparated);
    setCopiedTabHeaders(true);
    setTimeout(() => setCopiedTabHeaders(false), 2500);
  };

  const appsScriptTemplate = `function doGet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const rows = sheet.getDataRange().getValues();
  if (rows.length <= 1) {
    return ContentService.createTextOutput(JSON.stringify([]))
      .setMimeType(ContentService.MimeType.JSON);
  }
  const headers = rows[0].map(String);
  const result = [];
  for (let i = 1; i < rows.length; i++) {
    const obj = { _row: i + 1 };
    headers.forEach((h, colIdx) => {
      if (h) obj[h] = rows[i][colIdx];
    });
    result.push(obj);
  }
  return ContentService.createTextOutput(JSON.stringify(result))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  const payload = JSON.parse(e.postData.contents);
  const data = payload.data || {};
  let lastCol = sheet.getLastColumn();
  let headers = lastCol > 0 ? sheet.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];

  if (headers.length === 0 || headers.every(h => !h)) {
    headers = Object.keys(data);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }

  const rowValues = headers.map(h => data[h] !== undefined ? data[h] : '');

  if (payload.action === 'update' && payload.row) {
    const rowNum = Number(payload.row);
    sheet.getRange(rowNum, 1, 1, headers.length).setValues([rowValues]);
    return ContentService.createTextOutput(JSON.stringify({ status: 'updated', _row: rowNum }))
      .setMimeType(ContentService.MimeType.JSON);
  } else {
    sheet.appendRow(rowValues);
    const newRow = sheet.getLastRow();
    return ContentService.createTextOutput(JSON.stringify({ status: 'added', _row: newRow }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}`;

  const handleCopyAppsScript = () => {
    navigator.clipboard.writeText(appsScriptTemplate);
    setCopiedAppsScript(true);
    setTimeout(() => setCopiedAppsScript(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl shadow-xl max-w-2xl w-full overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Table className="w-4 h-4 text-emerald-700" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Conexão de Banco de Dados — Google Sheets API
              </h2>
              <p className="text-[11px] text-slate-500">
                Sincronização de medicamentos e materiais hospitalares (GET `_row` / POST `add` & `update`)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {/* Status Summary */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs">
              <div className="font-bold text-slate-900 flex items-center gap-2">
                <span>
                  Status:{' '}
                  {syncStatus === 'loading'
                    ? 'Buscando registros (GET)...'
                    : syncStatus === 'saving'
                    ? 'Salvando registro (POST)...'
                    : syncStatus === 'synced'
                    ? 'Conectado e Sincronizado'
                    : syncStatus === 'error'
                    ? 'Atenção na Resposta da URL'
                    : 'Pronto'}
                </span>
                {lastSyncedAt && (
                  <span className="text-[11px] font-normal text-slate-500 font-mono">
                    ({lastSyncedAt})
                  </span>
                )}
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5 font-mono tabular-nums">
                {syncedRowsCount} de {totalMedicationsCount} registros vinculados com linha `_row` na planilha
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onFetchFromSheet}
                disabled={syncStatus === 'loading' || syncStatus === 'saving'}
                className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded hover:bg-slate-100 transition-colors flex items-center gap-1.5"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    syncStatus === 'loading' ? 'animate-spin' : ''
                  }`}
                />
                Buscar Dados (GET)
              </button>

              <button
                type="button"
                onClick={onSyncAllToSheet}
                disabled={syncStatus === 'loading' || syncStatus === 'saving'}
                className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded hover:bg-emerald-800 transition-colors flex items-center gap-1.5"
              >
                <CloudUpload className="w-3.5 h-3.5" />
                Enviar Todos (POST)
              </button>
            </div>
          </div>

          {lastSyncError && (
            <div className="p-3 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-950 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="font-bold">Detalhes da requisição à planilha:</div>
                <p className="text-[11px] leading-relaxed">{lastSyncError}</p>
              </div>
            </div>
          )}

          {/* URL Configuration */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 text-slate-500" />
              URL da API do Google Apps Script / Planilha
            </label>
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/..."
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            {isEditUrl && (
              <p className="text-[11px] text-amber-800 bg-amber-50/80 border border-amber-200 rounded px-2.5 py-1.5 leading-relaxed">
                <strong>Dica:</strong> A URL atual termina em <code>/edit</code> (link do editor do projeto Apps Script). O aplicativo já está enviando GET e POST para ela conforme configurado. Caso o Google bloqueie requisições diretas ao link <code>/edit</code> por login, clique em <strong>Implantar &rarr; Nova implantação &rarr; App da Web</strong> no Apps Script (Acesso: <em>Qualquer pessoa</em>) e cole aqui a URL terminada em <code>/exec</code>.
              </p>
            )}
          </div>

          {/* Column Headers Mapping (1st Row of Spreadsheet) */}
          <div className="space-y-2 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-900">
                  Cabeçalhos da 1ª Linha da Planilha (Chaves enviadas em <code>data</code>)
                </label>
                <p className="text-[11px] text-slate-500">
                  Ao buscar dados via GET, o app detecta automaticamente os cabeçalhos existentes na planilha. Você também pode definir ou copiar a 1ª linha abaixo:
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setHeadersInput(DEFAULT_SHEET_HEADERS.join(', '))}
                  className="px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 rounded hover:bg-slate-200"
                >
                  Padrão (camelCase)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setHeadersInput(PORTUGUESE_SHEET_HEADERS.join(', '))
                  }
                  className="px-2 py-1 text-[11px] font-medium bg-slate-100 text-slate-700 rounded hover:bg-slate-200"
                >
                  Português (Planilha)
                </button>
              </div>
            </div>

            <textarea
              rows={3}
              value={headersInput}
              onChange={(e) => setHeadersInput(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCopyRow1ForSheets}
                className="px-3 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded hover:bg-sky-100 transition-colors inline-flex items-center gap-1.5"
              >
                {copiedTabHeaders ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Cabeçalhos Copiados! Cole na célula A1 da Planilha
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Cabeçalhos (Separados por TAB para Célula A1)
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleCopyAppsScript}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors inline-flex items-center gap-1.5"
              >
                {copiedAppsScript ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    Script doGet/doPost Copiado!
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copiar Código Apps Script (doGet / doPost)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Protocol Reference */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1 text-[11px] text-slate-600 font-mono">
            <div className="font-sans font-bold text-slate-800 mb-1">
              Formato de Comunicação Ativo:
            </div>
            <div>• GET &rarr; Recebe lista de itens com campo <code>_row</code></div>
            <div>
              • POST (Content-Type: <code>text/plain;charset=utf-8</code>) Novo:{' '}
              <code>{`{"action": "add", "data": { ...colunas... }}`}</code>
            </div>
            <div>
              • POST (Content-Type: <code>text/plain;charset=utf-8</code>) Edição:{' '}
              <code>{`{"action": "update", "row": item._row, "data": { ...colunas... }}`}</code>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100"
          >
            Fechar
          </button>
          <button
            type="button"
            onClick={handleApplyConfig}
            className="px-4 py-1.5 text-xs font-semibold text-white bg-sky-700 rounded-md hover:bg-sky-800"
          >
            Salvar Configuração e Reconectar
          </button>
        </div>
      </div>
    </div>
  );
};
