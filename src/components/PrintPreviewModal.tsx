import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Printer,
  FileDown,
  Loader2,
  AlertTriangle,
  FileSpreadsheet,
  ScrollText,
  Plus,
  Minus,
  CheckCircle2,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { toPng, toSvg } from 'html-to-image';
import {
  BinTemplateId,
  LabelRenderConfig,
  MedicationItem,
  PrintQueueItem,
} from '../types/label';
import { LABEL_TEMPLATES } from '../data/hospitalCatalog';
import { HospitalLabelRenderer } from './HospitalLabelRenderer';

export interface ResolvedPrintableLabel {
  key: string;
  cacheKey: string;
  medication: MedicationItem;
  templateId: BinTemplateId;
  widthMm: number;
  heightMm: number;
  kanbanBin: 1 | 2;
}

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMedication: MedicationItem;
  queue: PrintQueueItem[];
  config: LabelRenderConfig;
  onUpdateConfig: (partial: Partial<LabelRenderConfig>) => void;
  onNotify: (msg: string) => void;
  onResolvedLabelsChange?: (labels: ResolvedPrintableLabel[]) => void;
}

function getTemplateDimensions(
  templateId: BinTemplateId,
  customWidthMm: number,
  customHeightMm: number
): { widthMm: number; heightMm: number } {
  if (templateId === 'custom') {
    return { widthMm: customWidthMm, heightMm: customHeightMm };
  }
  const tpl = LABEL_TEMPLATES.find((t) => t.id === templateId);
  if (tpl) {
    return { widthMm: tpl.widthMm, heightMm: tpl.heightMm };
  }
  return { widthMm: customWidthMm || 57, heightMm: customHeightMm || 57 };
}

let pdfExportSequence = 0;

function sanitizeFileSlug(value: string, maxLen = 22): string {
  return (value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, maxLen)
    .replace(/-+$/g, '');
}

function buildStandardizedPdfFileName(
  labels: ResolvedPrintableLabel[],
  mediaMode: LabelRenderConfig['printMediaMode']
): string {
  pdfExportSequence += 1;
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
    now.getDate()
  )}`;
  const timePart = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(
    now.getSeconds()
  )}`;
  const seqPart = pad(pdfExportSequence);
  const modePart = mediaMode === 'thermal_roll' ? 'TERMICO' : 'A4';

  const uniqueMedIds = new Set(labels.map((l) => l.medication.id));
  let itemPart = `LOTE-${labels.length}ETQ`;
  if (uniqueMedIds.size === 1 && labels[0]) {
    const med = labels[0].medication;
    const mergedCount = med.mergedMaterials?.length || 0;
    const nameSlug = sanitizeFileSlug(med.dcbName, 18) || 'ETIQUETA';
    const codeSlug = sanitizeFileSlug(med.code, 10);
    if (mergedCount > 0) {
      itemPart = `${nameSlug}-MESCLADA-${mergedCount + 1}MAT`;
    } else {
      itemPart = codeSlug ? `${nameSlug}-COD${codeSlug}` : nameSlug;
    }
  }

  return `HMQ-ETIQUETAS-${modePart}-${itemPart}-${datePart}-${timePart}-${seqPart}.pdf`;
}

let cachedFontEmbedCssPromise: Promise<string> | null = null;

async function getSafeFontEmbedCss(): Promise<string> {
  if (cachedFontEmbedCssPromise) {
    return cachedFontEmbedCssPromise;
  }
  cachedFontEmbedCssPromise = (async () => {
    try {
      const cssUrl =
        'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Public+Sans:wght@400;500;600;700;800;900&display=swap';
      const res = await fetch(cssUrl);
      if (!res.ok) return '';
      let cssText = await res.text();
      const urlMatches = Array.from(
        new Set(cssText.match(/https:\/\/fonts\.gstatic\.com\/[^)\s"']+/g) || [])
      );
      await Promise.all(
        urlMatches.map(async (fontUrl) => {
          try {
            const fontRes = await fetch(fontUrl);
            if (!fontRes.ok) return;
            const blob = await fontRes.blob();
            const dataUrl = await new Promise<string>((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () =>
                resolve(typeof reader.result === 'string' ? reader.result : '');
              reader.onerror = () => resolve('');
              reader.readAsDataURL(blob);
            });
            if (dataUrl) {
              cssText = cssText.split(fontUrl).join(dataUrl);
            }
          } catch {
            // Ignore individual font fetch errors
          }
        })
      );
      return cssText;
    } catch {
      return '';
    }
  })();
  return cachedFontEmbedCssPromise;
}

/**
 * Renderiza uma etiqueta DOM diretamente em 600 DPI reais escalando a raiz SVG
 * (<svg width/height> + viewBox original) antes da rasterização pelo navegador.
 * Isso evita o bug do Chromium que rasteriza <foreignObject> em 96 DPI e depois
 * faz upscale borrado no canvas, entregando texto e bordas nítidos para impressão.
 */
async function renderLabelToHighDpiPng(
  wrapperNode: HTMLElement,
  widthMm: number,
  heightMm: number,
  fontEmbedCss: string
): Promise<string> {
  const targetNode =
    (wrapperNode.querySelector('.physical-label-surface') as HTMLElement) ||
    wrapperNode;

  const rect = targetNode.getBoundingClientRect();
  const cssW = rect.width > 10 ? rect.width : (widthMm * 96) / 25.4;
  const cssH = rect.height > 10 ? rect.height : (heightMm * 96) / 25.4;

  // 600 DPI reais (mantendo o teto de ~12 megapixels para compatibilidade total em todos os navegadores)
  let targetDpi = 600;
  let targetW = Math.round((widthMm / 25.4) * targetDpi);
  let targetH = Math.round((heightMm / 25.4) * targetDpi);
  const maxPixels = 12_000_000;
  if (targetW * targetH > maxPixels) {
    const scaleDown = Math.sqrt(maxPixels / (targetW * targetH));
    targetW = Math.max(1, Math.round(targetW * scaleDown));
    targetH = Math.max(1, Math.round(targetH * scaleDown));
  }

  try {
    const svgDataUrl = await toSvg(targetNode, {
      width: cssW,
      height: cssH,
      backgroundColor: '#FFFFFF',
      cacheBust: true,
      fontEmbedCSS: fontEmbedCss,
      style: {
        margin: '0',
        transform: 'none',
      },
    });

    const prefix = 'data:image/svg+xml;charset=utf-8,';
    if (!svgDataUrl.startsWith(prefix)) {
      throw new Error('Unexpected SVG data URL format');
    }

    const rawSvg = decodeURIComponent(svgDataUrl.slice(prefix.length));
    let scaledSvg = rawSvg;

    try {
      const parser = new DOMParser();
      const svgDoc = parser.parseFromString(rawSvg, 'image/svg+xml');
      const svgRoot = svgDoc.documentElement;
      if (svgRoot && svgRoot.tagName.toLowerCase() === 'svg') {
        svgRoot.setAttribute('width', String(targetW));
        svgRoot.setAttribute('height', String(targetH));
        svgRoot.setAttribute('viewBox', `0 0 ${cssW} ${cssH}`);

        // Remove alturas congeladas (height / block-size) copiadas pelo getComputedStyle
        // em blocos de texto internos para evitar linhas em branco fantasmas no PDF
        const surface =
          svgDoc.querySelector('.physical-label-surface') ||
          svgDoc.querySelector('foreignObject > *');
        if (surface) {
          const descendants = surface.querySelectorAll('*');
          descendants.forEach((node) => {
            const tag = node.tagName.toLowerCase();
            if (
              node.namespaceURI === 'http://www.w3.org/2000/svg' ||
              tag === 'svg' ||
              tag === 'img' ||
              tag === 'canvas'
            ) {
              return;
            }
            const htmlEl = node as HTMLElement;
            if (htmlEl.style) {
              htmlEl.style.removeProperty('height');
              htmlEl.style.removeProperty('block-size');
            }
          });
        }

        scaledSvg = new XMLSerializer().serializeToString(svgDoc);
      } else {
        throw new Error('Invalid parsed SVG root');
      }
    } catch {
      scaledSvg = rawSvg.replace(
        /<svg\b([^>]*)>/i,
        (_match, attrs: string) => {
          const cleaned = attrs
            .replace(/\swidth="[^"]*"/i, '')
            .replace(/\sheight="[^"]*"/i, '')
            .replace(/\sviewBox="[^"]*"/i, '');
          return `<svg${cleaned} width="${targetW}" height="${targetH}" viewBox="0 0 ${cssW} ${cssH}">`;
        }
      );
    }

    const highResSvgUrl = `${prefix}${encodeURIComponent(scaledSvg)}`;

    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.decoding = 'sync';
      image.onload = () => resolve(image);
      image.onerror = (err) => reject(err);
      image.width = targetW;
      image.height = targetH;
      image.src = highResSvgUrl;
    });

    if (typeof img.decode === 'function') {
      await img.decode().catch(() => undefined);
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, targetW, targetH);

    return canvas.toDataURL('image/png');
  } catch {
    // Fallback de alta resolução caso algum navegador bloqueie o SVG escalado
    return toPng(targetNode, {
      pixelRatio: targetW / cssW,
      skipAutoScale: true,
      backgroundColor: '#FFFFFF',
      cacheBust: true,
      fontEmbedCSS: fontEmbedCss,
    });
  }
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  activeMedication,
  queue,
  config,
  onUpdateConfig,
  onNotify,
  onResolvedLabelsChange,
}) => {
  const isFractionationTemplate = config.templateId.startsWith('frac_');
  const [printSource, setPrintSource] = useState<'queue' | 'current'>(
    queue.length > 0 ? 'queue' : 'current'
  );
  const [currentCopies, setCurrentCopies] = useState<number>(
    isFractionationTemplate ? 2 : 5
  );
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [exportProgress, setExportProgress] = useState<string>('');
  const [sandboxBlockedWarning, setSandboxBlockedWarning] =
    useState<boolean>(false);

  const labelNodesRef = useRef<Map<string, HTMLDivElement>>(new Map());

  // Sync default source and default copy count whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setPrintSource(queue.length > 0 ? 'queue' : 'current');
      setCurrentCopies(config.templateId.startsWith('frac_') ? 2 : 5);
      setSandboxBlockedWarning(false);
    }
  }, [isOpen, queue.length, config.templateId]);

  const queueTotalLabels = useMemo(
    () =>
      queue.reduce(
        (acc, item) => acc + item.quantity * (item.generateKanbanPair ? 2 : 1),
        0
      ),
    [queue]
  );

  const resolvedLabels: ResolvedPrintableLabel[] = useMemo(() => {
    const list: ResolvedPrintableLabel[] = [];

    if (printSource === 'queue' && queue.length > 0) {
      queue.forEach((qItem) => {
        const dims = getTemplateDimensions(
          qItem.templateId,
          qItem.customWidthMm,
          qItem.customHeightMm
        );
        const mergedKeyPart = qItem.medication.mergedMaterials?.length
          ? `-m-${qItem.medication.mergedMaterials.map((m) => m.id).join('_')}`
          : '';
        for (let i = 0; i < qItem.quantity; i++) {
          if (qItem.generateKanbanPair) {
            list.push({
              key: `${qItem.id}-${i}-b1`,
              cacheKey: `${qItem.id}-b1${mergedKeyPart}`,
              medication: qItem.medication,
              templateId: qItem.templateId,
              widthMm: dims.widthMm,
              heightMm: dims.heightMm,
              kanbanBin: 1,
            });
            list.push({
              key: `${qItem.id}-${i}-b2`,
              cacheKey: `${qItem.id}-b2${mergedKeyPart}`,
              medication: qItem.medication,
              templateId: qItem.templateId,
              widthMm: dims.widthMm,
              heightMm: dims.heightMm,
              kanbanBin: 2,
            });
          } else {
            const kb = qItem.medication.kanbanBinNumber || 1;
            list.push({
              key: `${qItem.id}-${i}`,
              cacheKey: `${qItem.id}-b${kb}${mergedKeyPart}`,
              medication: qItem.medication,
              templateId: qItem.templateId,
              widthMm: dims.widthMm,
              heightMm: dims.heightMm,
              kanbanBin: kb,
            });
          }
        }
      });
    } else {
      const dims = getTemplateDimensions(
        config.templateId,
        config.customWidthMm,
        config.customHeightMm
      );
      const kb = activeMedication.kanbanBinNumber || 1;
      const mergedKeyPart = activeMedication.mergedMaterials?.length
        ? `-m-${activeMedication.mergedMaterials.map((m) => m.id).join('_')}`
        : '';
      for (let i = 0; i < Math.max(1, currentCopies); i++) {
        list.push({
          key: `current-${activeMedication.id}-${i}`,
          cacheKey: `current-${activeMedication.id}-${config.templateId}-${kb}${mergedKeyPart}`,
          medication: activeMedication,
          templateId: config.templateId,
          widthMm: dims.widthMm,
          heightMm: dims.heightMm,
          kanbanBin: kb,
        });
      }
    }

    return list;
  }, [
    printSource,
    queue,
    activeMedication,
    config.templateId,
    config.customWidthMm,
    config.customHeightMm,
    currentCopies,
  ]);

  useEffect(() => {
    if (isOpen && onResolvedLabelsChange) {
      onResolvedLabelsChange(resolvedLabels);
    }
  }, [isOpen, resolvedLabels, onResolvedLabelsChange]);

  if (!isOpen) return null;

  // 1) Native browser print with sandbox-block detection
  const handleDirectBrowserPrint = () => {
    setSandboxBlockedWarning(false);
    let printDialogOpened = false;
    const previousTitle = document.title;
    const printJobTitle = buildStandardizedPdfFileName(
      resolvedLabels,
      config.printMediaMode
    ).replace(/\.pdf$/i, '');

    const restoreTitle = () => {
      document.title = previousTitle;
    };

    const onBeforePrint = () => {
      printDialogOpened = true;
    };

    document.title = printJobTitle;
    window.addEventListener('beforeprint', onBeforePrint, { once: true });
    window.addEventListener('afterprint', restoreTitle, { once: true });

    try {
      window.print();
    } catch {
      printDialogOpened = false;
      restoreTitle();
    }

    // Check after a short tick whether the browser actually opened the print dialog.
    // Inside sandboxed iframes without allow-modals, window.print() returns immediately without firing beforeprint.
    window.setTimeout(() => {
      window.removeEventListener('beforeprint', onBeforePrint);
      if (!printDialogOpened) {
        restoreTitle();
        setSandboxBlockedWarning(true);
      }
    }, 350);
  };

  // 2) Exact 1:1 millimeter PDF export (works reliably inside iframes and all browsers)
  const handleExportPdf = async () => {
    if (resolvedLabels.length === 0) return;
    setIsExportingPdf(true);
    setSandboxBlockedWarning(false);
    setExportProgress('Capturando etiquetas em ultra definição (600 DPI)...');

    try {
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }

      // Cache PNG data URLs by unique cacheKey so repeated copies render instantly
      const pngCache = new Map<string, string>();
      const uniqueEntries: ResolvedPrintableLabel[] = [];
      const seenCacheKeys = new Set<string>();

      for (const entry of resolvedLabels) {
        if (!seenCacheKeys.has(entry.cacheKey)) {
          seenCacheKeys.add(entry.cacheKey);
          uniqueEntries.push(entry);
        }
      }

      const fontEmbedCss = await getSafeFontEmbedCss();

      for (let i = 0; i < uniqueEntries.length; i++) {
        const entry = uniqueEntries[i];
        setExportProgress(
          `Renderizando modelo ${i + 1} de ${uniqueEntries.length} (600 DPI)...`
        );
        const node = labelNodesRef.current.get(entry.cacheKey);
        if (!node) continue;

        const dataUrl = await renderLabelToHighDpiPng(
          node,
          entry.widthMm,
          entry.heightMm,
          fontEmbedCss
        );
        pngCache.set(entry.cacheKey, dataUrl);
      }

      setExportProgress('Montando documento PDF em milímetros exatos...');

      if (config.printMediaMode === 'thermal_roll') {
        const first = resolvedLabels[0];
        const firstOrient =
          first.widthMm >= first.heightMm ? 'landscape' : 'portrait';
        const pdf = new jsPDF({
          orientation: firstOrient,
          unit: 'mm',
          format: [first.widthMm, first.heightMm],
          compress: true,
          precision: 16,
        });

        resolvedLabels.forEach((entry, idx) => {
          if (idx > 0) {
            const orient =
              entry.widthMm >= entry.heightMm ? 'landscape' : 'portrait';
            pdf.addPage([entry.widthMm, entry.heightMm], orient);
          }
          const img = pngCache.get(entry.cacheKey);
          if (img) {
            pdf.addImage(
              img,
              'PNG',
              0,
              0,
              entry.widthMm,
              entry.heightMm,
              entry.cacheKey,
              'NONE'
            );
          }
        });

        const fileName = buildStandardizedPdfFileName(
          resolvedLabels,
          'thermal_roll'
        );
        pdf.save(fileName);
        onNotify(
          `PDF salvo: ${fileName} (${resolvedLabels.length} etiqueta(s) em escala 1:1 mm).`
        );
      } else {
        // Folha A4 (210 × 297 mm) centralizada horizontalmente e verticalmente na página
        const pageW = 210;
        const pageH = 297;
        const margin = Math.max(4, config.sheetMarginMm || 4.5);
        const gap = 0.6; // Espaçamento compacto de 0,6 mm entre etiquetas na impressão
        const maxUsableW = pageW - margin * 2;
        const maxUsableH = pageH - margin * 2;

        interface LayoutRow {
          items: ResolvedPrintableLabel[];
          widthMm: number;
          heightMm: number;
        }

        // 1. Agrupa etiquetas em linhas
        const rows: LayoutRow[] = [];
        let currentRowItems: ResolvedPrintableLabel[] = [];
        let currentRowW = 0;
        let currentRowH = 0;

        for (const entry of resolvedLabels) {
          const w = entry.widthMm;
          const h = entry.heightMm;
          const nextW =
            currentRowItems.length === 0 ? w : currentRowW + gap + w;

          if (currentRowItems.length > 0 && nextW > maxUsableW + 0.1) {
            rows.push({
              items: currentRowItems,
              widthMm: currentRowW,
              heightMm: currentRowH,
            });
            currentRowItems = [entry];
            currentRowW = w;
            currentRowH = h;
          } else {
            currentRowItems.push(entry);
            currentRowW = nextW;
            if (h > currentRowH) currentRowH = h;
          }
        }
        if (currentRowItems.length > 0) {
          rows.push({
            items: currentRowItems,
            widthMm: currentRowW,
            heightMm: currentRowH,
          });
        }

        // 2. Agrupa linhas em páginas A4
        const pages: { rows: LayoutRow[]; totalHeightMm: number }[] = [];
        let currentPageRows: LayoutRow[] = [];
        let currentPageH = 0;

        for (const row of rows) {
          const nextH =
            currentPageRows.length === 0
              ? row.heightMm
              : currentPageH + gap + row.heightMm;

          if (currentPageRows.length > 0 && nextH > maxUsableH + 0.1) {
            pages.push({
              rows: currentPageRows,
              totalHeightMm: currentPageH,
            });
            currentPageRows = [row];
            currentPageH = row.heightMm;
          } else {
            currentPageRows.push(row);
            currentPageH = nextH;
          }
        }
        if (currentPageRows.length > 0) {
          pages.push({
            rows: currentPageRows,
            totalHeightMm: currentPageH,
          });
        }

        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'mm',
          format: 'a4',
          compress: true,
          precision: 16,
        });

        // 3. Renderiza cada página centralizando o bloco verticalmente e cada linha horizontalmente
        pages.forEach((page, pageIdx) => {
          if (pageIdx > 0) {
            pdf.addPage('a4', 'portrait');
          }
          let cursorY = Math.max(margin, (pageH - page.totalHeightMm) / 2);

          for (const row of page.rows) {
            let cursorX = Math.max(margin, (pageW - row.widthMm) / 2);
            for (const entry of row.items) {
              const img = pngCache.get(entry.cacheKey);
              const itemOffsetY = cursorY + (row.heightMm - entry.heightMm) / 2;
              if (img) {
                pdf.addImage(
                  img,
                  'PNG',
                  cursorX,
                  itemOffsetY,
                  entry.widthMm,
                  entry.heightMm,
                  entry.cacheKey,
                  'NONE'
                );
              }
              cursorX += entry.widthMm + gap;
            }
            cursorY += row.heightMm + gap;
          }
        });

        const fileName = buildStandardizedPdfFileName(
          resolvedLabels,
          'a4_sheet'
        );
        pdf.save(fileName);
        onNotify(
          `PDF salvo: ${fileName} (${resolvedLabels.length} etiqueta(s) em escala 1:1 mm).`
        );
      }
    } catch (err) {
      console.error('Erro ao gerar PDF:', err);
      onNotify(
        'Não foi possível gerar o PDF. Tente a opção "Imprimir no Navegador".'
      );
    } finally {
      setIsExportingPdf(false);
      setExportProgress('');
    }
  };


  return (
    <div className="no-print fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Printer className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-bold truncate">
                Central de Impressão e Exportação
              </h2>
              <p className="text-[11px] text-slate-300 truncate">
                {resolvedLabels.length} etiqueta(s) pronta(s) ·{' '}
                {config.printMediaMode === 'a4_sheet'
                  ? 'Folha A4 (210 × 297 mm)'
                  : 'Rolo Térmico Contínuo'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-md transition-colors"
            title="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Print Controls & Action Bar */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Source & Media Toggles */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Source Toggle */}
              <div className="inline-flex items-center p-0.5 bg-slate-200/80 border border-slate-300/70 rounded-md text-xs">
                <button
                  type="button"
                  onClick={() => setPrintSource('current')}
                  className={`px-2.5 py-1.5 rounded font-semibold transition-colors whitespace-nowrap ${
                    printSource === 'current'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Etiqueta Atual
                </button>
                <button
                  type="button"
                  onClick={() => setPrintSource('queue')}
                  disabled={queueTotalLabels === 0}
                  className={`px-2.5 py-1.5 rounded font-semibold transition-colors whitespace-nowrap disabled:opacity-45 ${
                    printSource === 'queue'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Fila Completa ({queueTotalLabels})
                </button>
              </div>

              {/* Copy counter when printing current label */}
              {printSource === 'current' && (
                <div className="inline-flex items-center gap-1.5 bg-white border border-slate-300 rounded-md px-2 py-1 text-xs">
                  <span className="text-slate-600 font-medium">Cópias:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentCopies((c) => Math.max(1, c - 1))
                    }
                    className="p-0.5 text-slate-600 hover:bg-slate-100 rounded"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono font-bold text-slate-900 w-6 text-center tabular-nums">
                    {currentCopies}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentCopies((c) => Math.min(60, c + 1))
                    }
                    className="p-0.5 text-slate-600 hover:bg-slate-100 rounded"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Media Mode Toggle */}
              <div className="inline-flex items-center p-0.5 bg-slate-200/80 border border-slate-300/70 rounded-md text-xs">
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ printMediaMode: 'a4_sheet' })}
                  className={`px-2.5 py-1.5 rounded font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                    config.printMediaMode === 'a4_sheet'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Folha A4
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({ printMediaMode: 'thermal_roll' })
                  }
                  className={`px-2.5 py-1.5 rounded font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
                    config.printMediaMode === 'thermal_roll'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <ScrollText className="w-3.5 h-3.5" />
                  Rolo Térmico
                </button>
              </div>
            </div>

            {/* Primary Print & Export Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={isExportingPdf || resolvedLabels.length === 0}
                className="px-3.5 py-2 text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-xs"
              >
                {isExportingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {exportProgress || 'Salvando PDF...'}
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4" />
                    Salvar PDF
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDirectBrowserPrint}
                disabled={resolvedLabels.length === 0}
                className="px-3.5 py-2 text-xs font-bold text-white bg-slate-900 border border-slate-700 hover:bg-slate-800 disabled:opacity-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shadow-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                Imprimir no Navegador
              </button>
            </div>
          </div>

          {/* Sandbox Warning Banner if window.print() was blocked by iframe */}
          {sandboxBlockedWarning && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-2.5 text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">
                  A impressão direta do navegador foi bloqueada pelo modo de visualização embutido (iframe).
                </p>
                <p className="text-amber-900">
                  Clique em <strong>"Salvar PDF"</strong> acima para baixar o arquivo pronto nas dimensões exatas em milímetros e imprimir na sua impressora A4 ou térmica — ou abra o aplicativo em uma nova guia do navegador.
                </p>
              </div>
            </div>
          )}

          {!sandboxBlockedWarning && (
            <div className="flex items-center gap-2 text-[11px] text-slate-600">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                <strong>Dica de calibração:</strong> Ao imprimir o PDF ou a página, selecione <strong>Escala 100% (Tamanho Real)</strong> e marque <strong>Gráficos de plano de fundo</strong> para manter as faixas coloridas e os milímetros exatos.
              </span>
            </div>
          )}
        </div>

        {/* Live 1:1 Physical Preview Sheet */}
        <div className="print-preview-stage flex-1 overflow-auto p-6 bg-slate-200/80 flex justify-center">
          <div
            className="print-preview-sheet-surface bg-white shadow-md border border-slate-300 h-fit flex flex-col items-center justify-center"
            style={{
              backgroundColor: '#FFFFFF',
              width:
                config.printMediaMode === 'a4_sheet' ? '210mm' : 'fit-content',
              minHeight:
                config.printMediaMode === 'a4_sheet' ? '297mm' : 'auto',
              padding:
                config.printMediaMode === 'a4_sheet'
                  ? `${config.sheetMarginMm}mm`
                  : '6mm',
            }}
          >
            <div
              className={`sheet-render-grid w-full flex ${
                config.printMediaMode === 'a4_sheet'
                  ? 'flex-row flex-wrap items-center justify-center content-center'
                  : 'flex-col items-center justify-center'
              }`}
              style={{
                gap: '0.6mm',
              }}
            >
              {resolvedLabels.map((entry) => {
                // Capture only the first occurrence of each cacheKey for fast PDF generation
                const isFirstOfCacheKey =
                  resolvedLabels.find((e) => e.cacheKey === entry.cacheKey)
                    ?.key === entry.key;

                return (
                  <div
                    key={entry.key}
                    className="break-inside-avoid"
                    ref={(el) => {
                      if (isFirstOfCacheKey) {
                        if (el) {
                          labelNodesRef.current.set(entry.cacheKey, el);
                        } else {
                          labelNodesRef.current.delete(entry.cacheKey);
                        }
                      }
                    }}
                  >
                    <HospitalLabelRenderer
                      medication={entry.medication}
                      config={{
                        ...config,
                        customWidthMm: entry.widthMm,
                        customHeightMm: entry.heightMm,
                      }}
                      overrideTemplateId={entry.templateId}
                      overrideKanbanBin={entry.kanbanBin}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
