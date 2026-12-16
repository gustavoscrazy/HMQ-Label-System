import React from 'react';
import {
  Printer,
  Trash2,
  Plus,
  Minus,
  Layers,
  FileSpreadsheet,
  ScrollText,
} from 'lucide-react';
import {
  BinTemplateId,
  LabelRenderConfig,
  PrintQueueItem,
} from '../types/label';
import { LABEL_TEMPLATES } from '../data/hospitalCatalog';
import {
  HospitalLabelRenderer,
  ScientificNameText,
} from './HospitalLabelRenderer';

interface PrintQueueViewProps {
  queue: PrintQueueItem[];
  config: LabelRenderConfig;
  onUpdateConfig: (partial: Partial<LabelRenderConfig>) => void;
  onUpdateQueueItem: (id: string, partial: Partial<PrintQueueItem>) => void;
  onRemoveQueueItem: (id: string) => void;
  onClearQueue: () => void;
  onTriggerPrint: () => void;
  onAddSampleBatch: () => void;
}

export const PrintQueueView: React.FC<PrintQueueViewProps> = ({
  queue,
  config,
  onUpdateConfig,
  onUpdateQueueItem,
  onRemoveQueueItem,
  onClearQueue,
  onTriggerPrint,
  onAddSampleBatch,
}) => {
  // Expand queue into individual physical labels to render on the print sheet
  const expandedLabels: {
    key: string;
    item: PrintQueueItem;
    kanbanBin: 1 | 2;
  }[] = [];

  queue.forEach((qItem) => {
    for (let i = 0; i < qItem.quantity; i++) {
      if (qItem.generateKanbanPair) {
        expandedLabels.push({
          key: `${qItem.id}-${i}-bin1`,
          item: qItem,
          kanbanBin: 1,
        });
        expandedLabels.push({
          key: `${qItem.id}-${i}-bin2`,
          item: qItem,
          kanbanBin: 2,
        });
      } else {
        expandedLabels.push({
          key: `${qItem.id}-${i}`,
          item: qItem,
          kanbanBin: qItem.medication.kanbanBinNumber || 1,
        });
      }
    }
  });

  return (
    <div className="space-y-6">
      {/* Top Control & Summary Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Fila de Impressão em Lote & Calibração de Mídia (A4 / Rolo Térmico)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Combine diferentes tamanhos de etiquetas de bins ou gere cartelas de fracionamento na mesma folha A4 ou em bobina térmica contínua.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {queue.length > 0 && (
              <button
                type="button"
                onClick={onClearQueue}
                className="px-3 py-2 text-xs font-medium text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar Fila ({expandedLabels.length} etiq.)
              </button>
            )}

            <button
              type="button"
              onClick={onTriggerPrint}
              disabled={expandedLabels.length === 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 rounded-md hover:bg-sky-800 disabled:opacity-40 transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4" />
              Imprimir {expandedLabels.length} Etiqueta(s) Agora
            </button>
          </div>
        </div>

        {/* Print Media Calibration Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Modo de Mídia Física
            </label>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => onUpdateConfig({ printMediaMode: 'a4_sheet' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  config.printMediaMode === 'a4_sheet'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                Folha A4
              </button>
              <button
                type="button"
                onClick={() => onUpdateConfig({ printMediaMode: 'thermal_roll' })}
                className={`flex-1 py-1.5 px-2 text-xs font-medium rounded flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  config.printMediaMode === 'thermal_roll'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ScrollText className="w-3.5 h-3.5" />
                Rolo Térmico
              </button>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Espaçamento entre Etiquetas (mm)
            </label>
            <input
              type="number"
              min={0}
              max={15}
              step={1}
              value={config.sheetGapMm}
              onChange={(e) =>
                onUpdateConfig({ sheetGapMm: Math.max(0, Number(e.target.value) || 0) })
              }
              className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Margem da Folha (mm)
            </label>
            <input
              type="number"
              min={0}
              max={25}
              step={1}
              value={config.sheetMarginMm}
              onChange={(e) =>
                onUpdateConfig({
                  sheetMarginMm: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className="w-full px-3 py-1.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Linhas Guia de Recorte
            </label>
            <button
              type="button"
              onClick={() =>
                onUpdateConfig({ showBorderCutlines: !config.showBorderCutlines })
              }
              className={`w-full py-1.5 px-3 text-xs font-medium border rounded-md transition-colors ${
                config.showBorderCutlines
                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                  : 'bg-slate-50 border-slate-300 text-slate-700'
              }`}
            >
              {config.showBorderCutlines
                ? 'Ativadas (Tracejado de Corte)'
                : 'Desativadas (Borda Contínua)'}
            </button>
          </div>
        </div>
      </div>

      {/* Queue Items Table or Empty State */}
      {queue.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
          <div className="text-sm font-bold text-slate-900">
            A fila de impressão está vazia no momento
          </div>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Adicione etiquetas a partir do Estúdio de Criação, da Galeria de Tamanhos de Bin ou carregue um lote de demonstração com vários formatos.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onAddSampleBatch}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors inline-flex items-center gap-2"
            >
              <Layers className="w-4 h-4" />
              Carregar Lote Misto de Exemplo (Bins + Fracionamento)
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Itens na Fila ({queue.length} configurações · {expandedLabels.length} etiquetas físicas no total)
            </span>
          </div>
          <div className="divide-y divide-slate-200">
            {queue.map((item) => {
              return (
                <div
                  key={item.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-sky-800">
                        {item.medication.code}
                      </span>
                      <span className="text-sm font-bold text-slate-900">
                        <ScientificNameText text={item.medication.dcbName} />
                        {item.medication.concentration
                          ? ` (${item.medication.concentration})`
                          : ''}
                      </span>
                      {item.medication.mergedMaterials &&
                        item.medication.mergedMaterials.length > 0 && (
                          <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide bg-sky-100 text-sky-800 border border-sky-200 rounded">
                            Mesclada ({item.medication.mergedMaterials.length + 1} materiais)
                          </span>
                        )}
                    </div>
                    {item.medication.mergedMaterials &&
                      item.medication.mergedMaterials.length > 0 && (
                        <div className="text-xs text-slate-700">
                          <span className="font-semibold text-slate-500">
                            Mesclado com:{' '}
                          </span>
                          {item.medication.mergedMaterials
                            .map((m) =>
                              `${m.code ? `${m.code} · ` : ''}${m.dcbName}${
                                m.concentration ? ` (${m.concentration})` : ''
                              }`
                            )
                            .join(' + ')}
                        </div>
                      )}
                    <div className="text-xs text-slate-500 font-mono">
                      Endereço: {item.medication.aisle} · {item.medication.shelf} ·{' '}
                      {item.medication.binPosition} · Lote: {item.medication.batch}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {/* Template selector per queue item */}
                    <select
                      value={item.templateId}
                      onChange={(e) =>
                        onUpdateQueueItem(item.id, {
                          templateId: e.target.value as BinTemplateId,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded text-slate-900 font-medium"
                    >
                      {LABEL_TEMPLATES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.shortName} ({t.widthMm}×{t.heightMm}mm)
                        </option>
                      ))}
                    </select>

                    {/* Duplo Bin Toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateQueueItem(item.id, {
                          generateKanbanPair: !item.generateKanbanPair,
                        })
                      }
                      className={`px-2.5 py-1.5 text-xs font-medium border rounded transition-colors flex items-center gap-1 whitespace-nowrap ${
                        item.generateKanbanPair
                          ? 'bg-amber-50 border-amber-400 text-amber-900'
                          : 'bg-white border-slate-300 text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" />
                      {item.generateKanbanPair ? 'Par Bin 1+2 Ativo' : 'Etiqueta Simples'}
                    </button>

                    {/* Quantity Stepper */}
                    <div className="inline-flex items-center border border-slate-300 rounded bg-white">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQueueItem(item.id, {
                            quantity: Math.max(1, item.quantity - 1),
                          })
                        }
                        className="p-1.5 text-slate-600 hover:bg-slate-100"
                        aria-label="Diminuir quantidade"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        value={item.quantity}
                        onChange={(e) =>
                          onUpdateQueueItem(item.id, {
                            quantity: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        className="w-12 text-center text-xs font-mono font-bold tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateQueueItem(item.id, {
                            quantity: item.quantity + 1,
                          })
                        }
                        className="p-1.5 text-slate-600 hover:bg-slate-100"
                        aria-label="Aumentar quantidade"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveQueueItem(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600 transition-colors"
                      title="Remover da fila"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Live Print Sheet / Roll Preview */}
      {expandedLabels.length > 0 && (
        <div className="print-preview-stage bg-slate-200/80 border border-slate-300 rounded-lg p-6 overflow-x-auto">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Pré-visualização em Escala Real ({config.printMediaMode === 'a4_sheet' ? 'Folha A4 — 210 × 297 mm' : 'Bobina Térmica Contínua'})
            </span>
            <span className="text-xs font-mono text-slate-600 tabular-nums">
              Total: {expandedLabels.length} etiqueta(s) pronta(s) para impressão
            </span>
          </div>

          <div
            className="print-preview-sheet-surface bg-white shadow-md border border-slate-300 mx-auto box-border flex flex-col items-center justify-center"
            style={{
              width: config.printMediaMode === 'a4_sheet' ? '210mm' : 'fit-content',
              minHeight: config.printMediaMode === 'a4_sheet' ? '297mm' : 'auto',
              padding: `${config.sheetMarginMm}mm`,
            }}
          >
            <div
              className={`w-full flex ${
                config.printMediaMode === 'a4_sheet'
                  ? 'flex-row flex-wrap items-center justify-center content-center'
                  : 'flex-col items-center justify-center'
              }`}
              style={{ gap: '2mm' }}
            >
              {expandedLabels.map(({ key, item, kanbanBin }) => (
                <div key={key} className="break-inside-avoid">
                  <HospitalLabelRenderer
                    medication={item.medication}
                    config={{
                      ...config,
                      customWidthMm: item.customWidthMm,
                      customHeightMm: item.customHeightMm,
                    }}
                    overrideTemplateId={item.templateId}
                    overrideKanbanBin={kanbanBin}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
