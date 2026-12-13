import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Upload,
  Printer,
  Edit3,
  Trash2,
  CheckSquare,
  Square,
  Layers,
  RefreshCw,
  Table,
  Check,
} from 'lucide-react';
import {
  BinTemplateId,
  MedicationItem,
  WorkspaceCategoryTab,
} from '../types/label';
import {
  LABEL_TEMPLATES,
  WORKSPACE_CATEGORY_TABS,
  getItemsForCategoryTab,
} from '../data/hospitalCatalog';
import { formatBrDate } from './HospitalLabelRenderer';

interface CatalogManagerViewProps {
  medications: MedicationItem[];
  activeMedicationId: string;
  currentTemplateId: BinTemplateId;
  onSelectMedication: (med: MedicationItem) => void;
  onDeleteMedication: (id: string) => void;
  onBatchAddToQueue: (
    meds: MedicationItem[],
    templateId: BinTemplateId,
    quantityEach: number,
    kanbanPair: boolean
  ) => void;
  onImportMedications: (imported: MedicationItem[]) => void;
  onFetchFromSheet: () => Promise<void>;
  onOpenSheetsConfig: () => void;
  sheetSyncStatus: 'idle' | 'loading' | 'saving' | 'synced' | 'error';
}

export const CatalogManagerView: React.FC<CatalogManagerViewProps> = ({
  medications,
  activeMedicationId,
  currentTemplateId,
  onSelectMedication,
  onDeleteMedication,
  onBatchAddToQueue,
  onImportMedications,
  onFetchFromSheet,
  onOpenSheetsConfig,
  sheetSyncStatus,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [tabFilter, setTabFilter] = useState<WorkspaceCategoryTab | 'all'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [batchTemplateId, setBatchTemplateId] =
    useState<BinTemplateId>(currentTemplateId);
  const [batchQty, setBatchQty] = useState<number>(1);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [showAllRows, setShowAllRows] = useState<boolean>(false);

  const filteredMeds = useMemo(() => {
    const tabScopedMeds =
      tabFilter === 'all'
        ? medications
        : getItemsForCategoryTab(medications, tabFilter);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tabScopedMeds;
    return tabScopedMeds.filter(
      (m) =>
        m.dcbName.toLowerCase().includes(q) ||
        m.commercialName.toLowerCase().includes(q) ||
        m.code.toLowerCase().includes(q) ||
        m.aisle.toLowerCase().includes(q) ||
        m.sector.toLowerCase().includes(q) ||
        m.batch.toLowerCase().includes(q) ||
        (m.knownLots || []).some((l) => l.batch.toLowerCase().includes(q))
    );
  }, [medications, tabFilter, searchQuery]);

  const visibleMeds = showAllRows ? filteredMeds : filteredMeds.slice(0, 80);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredMeds.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredMeds.map((m) => m.id));
    }
  };

  const handleBatchSendToQueue = (kanbanPair = false) => {
    const chosen = medications.filter((m) => selectedIds.includes(m.id));
    if (chosen.length === 0) return;
    onBatchAddToQueue(chosen, batchTemplateId, batchQty, kanbanPair);
    setSelectedIds([]);
  };

  const handleExportCsv = () => {
    const headers = [
      'Aba_Coluna',
      'Tipo_Item',
      'Codigo_MV_Tasy',
      'EAN',
      'DCB_Material',
      'TallMan_ISMP',
      'Referencia',
      'Concentracao',
      'Classe',
      'Forma_Farmaceutica',
      'Via_Tipo_Uso',
      'Publico',
      'Fabricante',
      'Lote',
      'Validade',
      'Responsavel_Fracionamento',
      'Setor',
      'Corredor',
      'Prateleira',
      'Bin',
      'Estoque_Min',
      'Ponto_Pedido',
      'Estoque_Max',
      'Curva_ABC',
      'MAV',
      'Portaria_344',
      'Termolabil',
      'Fotossensivel',
      'LASA',
      'Antimicrobiano',
    ];
    const rows = medications.map((m) =>
      [
        `"${m.tabCategory || 'fracionamento'}"`,
        `"${m.itemType || 'Medicamento'}"`,
        m.code,
        m.ean,
        `"${m.dcbName}"`,
        `"${m.tallManName}"`,
        `"${m.commercialName}"`,
        `"${m.concentration}"`,
        `"${m.therapeuticClass}"`,
        `"${m.pharmaceuticalForm}"`,
        `"${m.route}"`,
        `"${m.targetAudience}"`,
        `"${m.manufacturer}"`,
        m.batch,
        m.expirationDate,
        `"${m.fractionatedBy}"`,
        `"${m.sector}"`,
        m.aisle,
        m.shelf,
        `"${m.binPosition}"`,
        m.stockMin,
        m.reorderPoint,
        m.stockMax,
        m.abcCurve,
        m.isHighAlert ? 'SIM' : 'NAO',
        m.isControlled ? 'SIM' : 'NAO',
        m.isThermolabile ? 'SIM' : 'NAO',
        m.isPhotosensitive ? 'SIM' : 'NAO',
        m.isLasa ? 'SIM' : 'NAO',
        m.isAntimicrobial ? 'SIM' : 'NAO',
      ].join(';')
    );

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `catalogo_bins_farmacia_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = String(event.target?.result || '');
      const lines = text
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) return;

      const parsed: MedicationItem[] = [];
      for (let i = 1; i < lines.length; i++) {
        const cols = lines[i]
          .split(/[;,]/)
          .map((c) => c.replace(/^"|"$/g, '').trim());
        if (cols.length >= 6) {
          parsed.push({
            id: `imp-${Date.now()}-${i}`,
            tabCategory: 'fracionamento',
            itemType: 'Medicamento',
            code: cols[0] || `MV-00${i}`,
            ean: cols[1] || '7890000000000',
            dcbName: cols[2] || 'Medicamento Importado',
            tallManName: cols[3] || cols[2] || 'Medicamento Importado',
            commercialName: cols[4] || cols[2] || '',
            concentration: cols[5] || '10 mg',
            therapeuticClass: 'Medicamento Padrão',
            pharmaceuticalForm: cols[6] || 'Comprimido Simples',
            route: cols[7] || 'Uso Oral',
            targetAudience: 'Uso Adulto e Pediátrico',
            manufacturer: cols[8] || 'Laboratório',
            batch: cols[9] || 'LOTE01',
            expirationDate: cols[10] || '2027-12-31',
            fractionationDate: '2026-11-11',
            beyondUseDate: '2027-05-11',
            fractionatedBy: 'Téc. Juliana Silva / Dra. Camila Borges',
            pharmacistName: 'Dra. Camila Borges',
            pharmacistCrf: 'CRF-SP 48.912',
            sector: cols[11] || 'Farmácia Central',
            aisle: cols[12] || 'COR-A',
            shelf: cols[13] || 'PRAT-01',
            binPosition: cols[14] || `BIN-0${i}`,
            stockMin: Number(cols[15]) || 20,
            reorderPoint: Number(cols[16]) || 40,
            stockMax: Number(cols[17]) || 100,
            abcCurve: (cols[18] as 'A' | 'B' | 'C') || 'A',
            xyzCurve: 'Z',
            kanbanBinNumber: 1,
            isHighAlert: cols[19]?.toUpperCase() === 'SIM',
            isControlled: cols[20]?.toUpperCase() === 'SIM',
            isThermolabile: cols[21]?.toUpperCase() === 'SIM',
            isPhotosensitive: cols[22]?.toUpperCase() === 'SIM',
            isLasa: cols[23]?.toUpperCase() === 'SIM',
            isFallRisk: false,
            isAntimicrobial: false,
          });
        }
      }
      if (parsed.length > 0) {
        onImportMedications(parsed);
        setImportStatus(
          `${parsed.length} itens importados e enviados para salvamento na planilha Google Sheets.`
        );
        setTimeout(() => setImportStatus(null), 4000);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
      {/* Header & Primary Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Banco de Dados Geral (Google Sheets) — Todas as 4 Abas
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Gerencie os registros de <strong>Fracionamento</strong>, <strong>Bins de Medicamentos</strong>, <strong>Bins de Materiais (Azul)</strong> e <strong>Bins de Materiais (Preto)</strong>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onFetchFromSheet}
            disabled={sheetSyncStatus === 'loading'}
            className="px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${
                sheetSyncStatus === 'loading' ? 'animate-spin' : ''
              }`}
            />
            Atualizar da Planilha (GET)
          </button>

          <button
            type="button"
            onClick={onOpenSheetsConfig}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Table className="w-3.5 h-3.5 text-emerald-700" />
            Configurar Planilha / Colunas
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar CSV
          </button>

          <label className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            Importar CSV
            <input
              type="file"
              accept=".csv,.txt"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {importStatus && (
        <div className="px-3 py-2 bg-emerald-50 border border-emerald-300 rounded text-xs font-medium text-emerald-900">
          {importStatus}
        </div>
      )}

      {/* Search & 4-Tab Filter Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por medicamento, material, código MV/Tasy, lote, corredor ou bin..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600 focus:bg-white"
          />
        </div>

        {/* Interactive Filter by the 4 Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTabFilter('all')}
            className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              tabFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todas as Abas ({medications.length})
          </button>
          {WORKSPACE_CATEGORY_TABS.map((t) => {
            const count = getItemsForCategoryTab(medications, t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTabFilter(t.id)}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  tabFilter === t.id
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span
                  style={{ backgroundColor: t.dotColorHex }}
                  className="w-2 h-2 rounded-full inline-block"
                />
                {t.shortTitle} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Multi-Select Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs font-semibold text-sky-950">
            {selectedIds.length} registro(s) selecionado(s) para geração em lote
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={batchTemplateId}
              onChange={(e) => setBatchTemplateId(e.target.value as BinTemplateId)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 font-medium"
            >
              {LABEL_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5 bg-white border border-slate-300 rounded px-2 py-1">
              <span className="text-xs text-slate-600">Qtd/item:</span>
              <input
                type="number"
                min={1}
                max={500}
                value={batchQty}
                onChange={(e) =>
                  setBatchQty(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-14 text-xs font-mono font-bold text-center focus:outline-none tabular-nums"
              />
            </div>

            <button
              type="button"
              onClick={() => handleBatchSendToQueue(false)}
              className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              Enviar Selecionados para Fila
            </button>

            <button
              type="button"
              onClick={() => handleBatchSendToQueue(true)}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-600 text-white rounded hover:bg-amber-700 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
              Gerar Pares Duplo Bin (Bin 1 + Bin 2)
            </button>
          </div>
        </div>
      )}

      {/* High-Density Data Grid */}
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
              <th className="py-2.5 px-3 w-10">
                <button
                  type="button"
                  onClick={toggleSelectAll}
                  className="text-slate-500 hover:text-slate-900 flex items-center"
                  aria-label="Selecionar todos"
                >
                  {selectedIds.length === filteredMeds.length &&
                  filteredMeds.length > 0 ? (
                    <CheckSquare className="w-4 h-4 text-sky-700" />
                  ) : (
                    <Square className="w-4 h-4" />
                  )}
                </button>
              </th>
              <th className="py-2.5 px-3">Planilha (_row)</th>
              <th className="py-2.5 px-3">Aba / Coluna</th>
              <th className="py-2.5 px-3">Código & Tipo</th>
              <th className="py-2.5 px-3">Medicamento / Material & Dose</th>
              <th className="py-2.5 px-3">Endereço Bin / Setor</th>
              <th className="py-2.5 px-3">Lote & Validade</th>
              <th className="py-2.5 px-3 text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-xs">
            {filteredMeds.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  Nenhum medicamento ou material encontrado com os filtros aplicados.
                </td>
              </tr>
            ) : (
              visibleMeds.map((med) => {
                const isSelected = selectedIds.includes(med.id);
                const isActive = med.id === activeMedicationId;
                const tabMeta =
                  WORKSPACE_CATEGORY_TABS.find(
                    (t) => t.id === (med.tabCategory || 'fracionamento')
                  ) || WORKSPACE_CATEGORY_TABS[0];

                return (
                  <tr
                    key={med.id}
                    className={`transition-colors ${
                      isActive
                        ? 'bg-sky-50/70'
                        : isSelected
                        ? 'bg-slate-50'
                        : 'hover:bg-slate-50/80'
                    }`}
                  >
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        onClick={() => toggleSelect(med.id)}
                        className="text-slate-500 hover:text-slate-900 flex items-center"
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-sky-700" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    </td>
                    <td className="py-2.5 px-3 font-mono whitespace-nowrap tabular-nums">
                      {typeof med._row === 'number' ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                          <Check className="w-3 h-3" />
                          Linha #{med._row}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-500">
                          Novo (add)
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded border ${tabMeta.badgeBgClass} ${tabMeta.badgeTextClass}`}
                      >
                        <span
                          style={{ backgroundColor: tabMeta.dotColorHex }}
                          className="w-2 h-2 rounded-full inline-block"
                        />
                        {tabMeta.shortTitle}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900 tabular-nums">
                        {med.code}
                      </div>
                      <div className="text-[10.5px] text-slate-500">
                        {med.itemType || 'Medicamento'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">
                        {med.dcbName} — {med.concentration}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        {med.therapeuticClass} · {med.pharmaceuticalForm} ·{' '}
                        <strong>{med.route}</strong>
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-semibold text-slate-900">
                        {med.aisle} · {med.shelf} · {med.binPosition}
                      </div>
                      <div className="text-[11px] text-slate-500">{med.sector}</div>
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {med.batch ? (
                          `Lote: ${med.batch}`
                        ) : (
                          <span className="text-amber-700 font-sans text-[11px] font-medium">
                            Lote: A preencher
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Validade: {formatBrDate(med.expirationDate)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectMedication(med)}
                          className="px-2.5 py-1 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded hover:bg-sky-100 transition-colors inline-flex items-center gap-1"
                        >
                          <Edit3 className="w-3 h-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onBatchAddToQueue([med], currentTemplateId, 1, false)
                          }
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-100 transition-colors inline-flex items-center gap-1"
                          title="Adicionar à fila de impressão"
                        >
                          <Plus className="w-3 h-3" />
                          Fila
                        </button>
                        {medications.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteMedication(med.id)}
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                            title="Remover do catálogo local"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {filteredMeds.length > 80 && (
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={() => setShowAllRows((prev) => !prev)}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors"
          >
            {showAllRows
              ? 'Mostrar primeiros 80 registros'
              : `Mostrar todos os ${filteredMeds.length} registros`}
          </button>
        </div>
      )}
    </div>
  );
};
