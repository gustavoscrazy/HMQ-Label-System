/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Printer,
  Plus,
  Layers,
  ZoomIn,
  ZoomOut,
  Wand2,
  Lock,
  Snowflake,
  SunDim,
  Eye,
  Activity,
  ShieldAlert,
  Check,
  Ruler,
  Edit3,
  Search,
  Sun,
  Moon,
  Monitor,
  X,
  RefreshCw,
  Download,
} from 'lucide-react';
import {
  BinTemplateId,
  LabelRenderConfig,
  MedicationItem,
  MedicationLotOption,
  MergedMaterialEntry,
  PrintQueueItem,
  WorkspaceCategoryTab,
} from './types/label';
import {
  INITIAL_MEDICATIONS,
  LABEL_TEMPLATES,
  PORTARIA_344_LIST_OPTIONS,
  WORKSPACE_CATEGORY_TABS,
  detectPortaria344ListByDcb,
  getItemsForCategoryTab,
  resolveAnvisaIn199TallMan,
  resolveMedicationControlStatus,
} from './data/hospitalCatalog';
import { isProntoSocorroStandardMedication } from './data/prontoSocorroStandardMeds';
import {
  limitCommercialNamesToThree,
  resolveBrazilianCommercialNames,
  stripCommercialNamesFromDcb,
} from './data/brazilianCommercialNames';
import {
  HospitalLabelRenderer,
  MavHighAlertSignIcon,
  ScientificNameText,
  formatBrDate,
} from './components/HospitalLabelRenderer';
import {
  PrintPreviewModal,
  type ResolvedPrintableLabel,
} from './components/PrintPreviewModal';
import { PrintQueueView } from './components/PrintQueueView';
import {
  applySavedVariableFields,
  clearLegacySessionStorage,
  flushSavedVariableFields,
  saveMedicationVariableFields,
} from './utils/workspacePersistence';

type TopLevelView = WorkspaceCategoryTab | 'catalog_queue';
type InspectorSection = 'clinical' | 'logistics' | 'safety';

const MM_TO_PX = 96 / 25.4;

function normalizeSearchText(value?: string | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`´]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesMedicationSearch(
  m: MedicationItem,
  normalizedQuery: string,
  includeLots = true
): boolean {
  if (!normalizedQuery) return true;
  const searchable = normalizeSearchText(
    [
      m.dcbName,
      m.tallManName,
      m.commercialName,
      m.concentration,
      m.pharmaceuticalForm,
      m.route,
      m.code,
      m.therapeuticClass,
      ...(includeLots ? (m.knownLots || []).map((l) => l.batch) : []),
    ].join(' ')
  );
  if (searchable.includes(normalizedQuery)) return true;
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  return tokens.length > 1 && tokens.every((token) => searchable.includes(token));
}

function classifyMedicationQuickCategory(
  m: MedicationItem,
  activeTab?: WorkspaceCategoryTab
):
  | 'antimicrobianos'
  | 'psicotropicos'
  | 'injetaveis'
  | 'solucoes_orais'
  | 'topicos'
  | 'comprimidos_comuns'
  | 'material' {
  if (m.itemType === 'Material Hospitalar') {
    return 'material';
  }
  if (m.isAntimicrobial) {
    return 'antimicrobianos';
  }
  const controlStatus = resolveMedicationControlStatus(m);
  const isLoperamida = /\bloperamida\b/i.test(m.dcbName || '');
  // Na aba Bins de Medicamentos (conforme tabela oficial Medicamentos Bins), Loperamida (Lista C1)
  // fica no filtro Psicotrópicos; em Fracionamento permanece em Comprimidos comuns.
  const treatLoperamidaAsCommon =
    isLoperamida && activeTab !== 'bins_medicamentos';
  if (
    Boolean(m.isControlled || controlStatus.isControlled) &&
    !treatLoperamidaAsCommon
  ) {
    return 'psicotropicos';
  }

  const rf = `${m.route || ''} ${m.pharmaceuticalForm || ''} ${
    m.dcbName || ''
  }`.toLowerCase();

  if (
    /injet[aá]vel|ampola|frasco-ampola|infus[aã]o|endovenos|intramuscular|subcut[aâ]ne|endotraqueal|parenteral|diluente|seringa preenchida|caneta preenchida|refil|flaconete|bolsa/.test(
      rf
    )
  ) {
    return 'injetaveis';
  }

  if (
    /t[oó]pic|creme|pomada|pasta|gel|geleia|lo[cç][aã]o|spray|oft[aá]lmic|col[ií]rio|otol[oó]gic|vaginal|retal|enema|inalat|aerossol|nebuliza[cç][aã]o|antiss[eé]ptic/.test(
      rf
    ) &&
    !/comprimido|c[aá]psula/.test(rf) &&
    !/formoterol|progesterona/.test(rf)
  ) {
    return 'topicos';
  }

  if (
    /solu[cç][aã]o oral|suspens[aã]o oral|xarope|gotas|p[oó] para suspens[aã]o oral|enxaguante bucal|uso bucal|f[oó]rmula infantil|[oó]leo mineral/.test(
      rf
    )
  ) {
    return 'solucoes_orais';
  }

  return 'comprimidos_comuns';
}

function matchesStudioQuickFilter(
  m: MedicationItem,
  filterId: string,
  activeTab?: WorkspaceCategoryTab
): boolean {
  if (!filterId || filterId === 'all') return true;
  if (filterId === 'pronto_socorro') {
    return isProntoSocorroStandardMedication(m);
  }
  if (filterId === 'medicamentos') {
    return (
      m.itemType !== 'Material Hospitalar' &&
      m.tabCategory !== 'bins_materiais_azul' &&
      m.tabCategory !== 'bins_materiais_preto'
    );
  }
  if (filterId.startsWith('mat_cat:')) {
    const targetCategory = filterId.slice('mat_cat:'.length).trim().toLowerCase();
    return (m.therapeuticClass || '').trim().toLowerCase() === targetCategory;
  }
  const cat = classifyMedicationQuickCategory(m, activeTab);
  if (filterId === 'via_oral_topico') {
    return (
      cat === 'comprimidos_comuns' ||
      cat === 'solucoes_orais' ||
      cat === 'topicos'
    );
  }
  return cat === filterId;
}

const AutoFitLabelPreviewBox: React.FC<{
  medication: MedicationItem;
  config: LabelRenderConfig;
  widthMm: number;
  heightMm: number;
}> = React.memo(({ medication, config, widthMm, heightMm }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [fitScale, setFitScale] = useState<number>(1);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;

    const computeFit = () => {
      const availW = Math.max(140, el.clientWidth - 24);
      const availH = 220;
      const labelW = Math.max(1, widthMm * MM_TO_PX);
      const labelH = Math.max(1, heightMm * MM_TO_PX);
      const raw = Math.min(availW / labelW, availH / labelH, 1.4);
      const nextScale = Math.max(0.45, Math.floor(raw * 100) / 100);
      setFitScale(nextScale);
    };

    computeFit();
    const ro = new ResizeObserver(computeFit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [widthMm, heightMm]);

  return (
    <div
      ref={boxRef}
      className="py-3 px-3 bg-white border border-slate-200 rounded-md flex items-center justify-center overflow-hidden min-h-[125px]"
    >
      <div
        className="shadow-xs bg-white shrink-0 overflow-hidden mx-auto"
        style={{
          width: `${widthMm * fitScale}mm`,
          height: `${heightMm * fitScale}mm`,
        }}
      >
        <HospitalLabelRenderer
          medication={medication}
          config={config}
          scale={fitScale}
        />
      </div>
    </div>
  );
});

export default function App() {
  const [activeView, setActiveView] = useState<TopLevelView>('fracionamento');
  const [activeCategoryTab, setActiveCategoryTab] =
    useState<WorkspaceCategoryTab>('fracionamento');

  const [medications, setMedications] = useState<MedicationItem[]>(() =>
    applySavedVariableFields(INITIAL_MEDICATIONS)
  );
  const [activeMedId, setActiveMedId] = useState<string>(() => {
    const initialMeds = applySavedVariableFields(INITIAL_MEDICATIONS);
    const firstFrac = initialMeds.find(
      (m) => m.tabCategory === 'fracionamento'
    );
    return (firstFrac || initialMeds[0]).id;
  });
  const [studioSearchQuery, setStudioSearchQuery] = useState<string>('');
  const [studioQuickFilter, setStudioQuickFilter] = useState<string>('all');
  const [showAllGalleryCards, setShowAllGalleryCards] =
    useState<boolean>(false);

  const [inspectorTab, setInspectorTab] =
    useState<InspectorSection>('clinical');
  const [canvasZoom, setCanvasZoom] = useState<number>(1.85);
  const [isManualZoom, setIsManualZoom] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const previewStageRef = useRef<HTMLDivElement | null>(null);
  const [mergedMaterialIds, setMergedMaterialIds] = useState<string[]>([]);
  const [mergeSearchQuery, setMergeSearchQuery] = useState<string>('');
  const [isMergeDropdownOpen, setIsMergeDropdownOpen] = useState<boolean>(false);
  const mergeBoxRef = useRef<HTMLDivElement | null>(null);
  const [appVersion, setAppVersion] = useState<string>(
    typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : '1.0.10'
  );
  const [desktopUpdateState, setDesktopUpdateState] = useState<{
    status:
      | 'idle'
      | 'checking'
      | 'downloading'
      | 'downloaded'
      | 'installing'
      | 'error';
    version?: string;
    percent?: number;
    transferred?: number;
    total?: number;
    message?: string;
    manual?: boolean;
    autoInstallSeconds?: number | null;
  }>({ status: 'idle' });

  useEffect(() => {
    const bridge = window.hmqUpdater;
    if (!bridge) return;

    bridge
      .getVersion()
      .then((ver) => {
        if (ver) setAppVersion(ver);
      })
      .catch(() => {
        // ignore version read error
      });

    const unsubscribe = bridge.onStatus((payload) => {
      if (payload.currentVersion) {
        setAppVersion(payload.currentVersion);
      }

      if (payload.status === 'checking') {
        setDesktopUpdateState((prev) => ({
          status: 'checking',
          version: prev.version,
          manual: Boolean(payload.manual),
        }));
      } else if (payload.status === 'available') {
        setDesktopUpdateState({
          status: 'downloading',
          version: payload.version,
          percent: 0,
          manual: Boolean(payload.manual),
        });
      } else if (payload.status === 'downloading') {
        setDesktopUpdateState((prev) => ({
          status: 'downloading',
          version: payload.version || prev.version,
          percent: payload.percent ?? prev.percent ?? 0,
          transferred: payload.transferred ?? prev.transferred,
          total: payload.total ?? prev.total,
          manual: payload.manual ?? prev.manual,
        }));
      } else if (payload.status === 'downloaded') {
        setDesktopUpdateState((prev) => {
          const isManual = Boolean(payload.manual ?? prev.manual);
          return {
            status: 'downloaded',
            version: payload.version || prev.version,
            percent: 100,
            manual: isManual,
            autoInstallSeconds: isManual ? 3 : null,
          };
        });
      } else if (payload.status === 'installing') {
        setDesktopUpdateState((prev) => ({
          status: 'installing',
          version: payload.version || prev.version,
          percent: 100,
        }));
      } else if (payload.status === 'not-available') {
        setDesktopUpdateState({ status: 'idle' });
        if (payload.manual) {
          const msg = `Você já está na versão mais recente (v${payload.version || payload.currentVersion || appVersion}).`;
          setToastMessage(msg);
          window.setTimeout(() => {
            setToastMessage((prev) => (prev === msg ? null : prev));
          }, 3800);
        }
      } else if (payload.status === 'error') {
        if (payload.manual) {
          setDesktopUpdateState({
            status: 'error',
            message:
              payload.message ||
              'Erro ao verificar atualizações no GitHub Releases.',
            manual: true,
          });
        } else {
          setDesktopUpdateState({ status: 'idle' });
        }
      }
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (
      desktopUpdateState.status !== 'downloaded' ||
      desktopUpdateState.autoInstallSeconds == null
    ) {
      return;
    }

    if (desktopUpdateState.autoInstallSeconds <= 0) {
      window.hmqUpdater?.installUpdate();
      return;
    }

    const timer = window.setTimeout(() => {
      setDesktopUpdateState((prev) => {
        if (prev.status !== 'downloaded' || prev.autoInstallSeconds == null) {
          return prev;
        }
        return {
          ...prev,
          autoInstallSeconds: prev.autoInstallSeconds - 1,
        };
      });
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [desktopUpdateState.status, desktopUpdateState.autoInstallSeconds]);

  const handleCheckForUpdates = async () => {
    const bridge = window.hmqUpdater;
    if (!bridge) {
      showToast(
        `Versão atual v${appVersion}. A atualização automática via GitHub Releases funciona no aplicativo desktop (.exe).`
      );
      return;
    }

    if (desktopUpdateState.status === 'downloaded') {
      await bridge.installUpdate();
      return;
    }

    if (
      desktopUpdateState.status === 'checking' ||
      desktopUpdateState.status === 'downloading' ||
      desktopUpdateState.status === 'installing'
    ) {
      return;
    }

    setDesktopUpdateState({ status: 'checking', manual: true });
    try {
      const result = await bridge.checkForUpdates({ manual: true });
      if (result?.skipped) {
        setDesktopUpdateState({ status: 'idle' });
        showToast(
          `Versão v${result.version || appVersion} em modo desenvolvimento. Use o executável compilado (.exe) para baixar atualizações do GitHub Releases.`
        );
      }
    } catch {
      setDesktopUpdateState({
        status: 'error',
        message: 'Não foi possível consultar o GitHub Releases.',
        manual: true,
      });
    }
  };

  const [themeMode, setThemeMode] = useState<'system' | 'light' | 'dark'>(() => {
    try {
      const saved = window.localStorage.getItem('medbin_theme_mode');
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        return saved;
      }
    } catch {
      // ignore localStorage access errors
    }
    return 'system';
  });

  useEffect(() => {
    try {
      window.localStorage.setItem('medbin_theme_mode', themeMode);
    } catch {
      // ignore
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        themeMode === 'dark' || (themeMode === 'system' && mediaQuery.matches);
      document.documentElement.classList.toggle('dark', shouldBeDark);
      document.documentElement.style.colorScheme = shouldBeDark
        ? 'dark'
        : 'light';
    };

    applyTheme();
    mediaQuery.addEventListener('change', applyTheme);
    return () => mediaQuery.removeEventListener('change', applyTheme);
  }, [themeMode]);

  const handleCycleThemeMode = () => {
    setThemeMode((prev) =>
      prev === 'system' ? 'dark' : prev === 'dark' ? 'light' : 'system'
    );
  };

  const [isPrintModalOpen, setIsPrintModalOpen] = useState<boolean>(false);
  const [modalPrintableLabels, setModalPrintableLabels] = useState<
    ResolvedPrintableLabel[] | null
  >(null);

  const [isLotSuggestionsOpen, setIsLotSuggestionsOpen] =
    useState<boolean>(false);
  const [labelQuantityToAdd, setLabelQuantityToAdd] = useState<number>(30);

  const [config, setConfig] = useState<LabelRenderConfig>(() => ({
    templateId: 'frac_padrao',
    customWidthMm: 57,
    customHeightMm: 57,
    barcodeType: 'none',
    useTallMan: true,
    showBorderCutlines: true,
    showColorHeaderStripe: true,
    showKanbanMetrics: true,
    showPharmacistSignature: true,
    fractionationColorScheme: 'auto',
    binColorTheme: 'clinical_auto',
    fontScale: 'normal',
    printMediaMode: 'a4_sheet',
    sheetGapMm: 0.6,
    sheetMarginMm: 4.5,
  }));

  // Sempre iniciar com a fila de impressão zerada; salvar localmente apenas Lote, Validade e Responsável
  const [printQueue, setPrintQueue] = useState<PrintQueueItem[]>([]);

  useEffect(() => {
    clearLegacySessionStorage();
    const handleUnload = () => {
      flushSavedVariableFields();
      clearLegacySessionStorage();
    };
    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);
    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, []);

  const activeTabMeta =
    WORKSPACE_CATEGORY_TABS.find((t) => t.id === activeCategoryTab) ||
    WORKSPACE_CATEGORY_TABS[0];

  const tabCounts = useMemo(() => {
    const counts: Record<WorkspaceCategoryTab, number> = {
      fracionamento: 0,
      bins_medicamentos: 0,
      bins_materiais_azul: 0,
      bins_materiais_preto: 0,
    };
    let medsCount = 0;
    let matsCount = 0;
    for (const m of medications) {
      if (
        m.itemType === 'Material Hospitalar' ||
        m.tabCategory === 'bins_materiais_azul' ||
        m.tabCategory === 'bins_materiais_preto'
      ) {
        matsCount++;
      } else {
        medsCount++;
      }
    }
    counts.fracionamento = medsCount;
    counts.bins_medicamentos = medsCount;
    counts.bins_materiais_azul = matsCount;
    counts.bins_materiais_preto = matsCount;
    return counts;
  }, [medications]);

  const isMaterialBinTab =
    activeCategoryTab === 'bins_materiais_azul' ||
    activeCategoryTab === 'bins_materiais_preto';

  const itemsInActiveTab = useMemo(
    () => getItemsForCategoryTab(medications, activeCategoryTab),
    [medications, activeCategoryTab]
  );

  const medicationItemsPool = useMemo(
    () =>
      medications.filter(
        (m) =>
          m.itemType !== 'Material Hospitalar' &&
          m.tabCategory !== 'bins_materiais_azul' &&
          m.tabCategory !== 'bins_materiais_preto'
      ),
    [medications]
  );

  const materialCategoryFilterOptions = useMemo(() => {
    if (!isMaterialBinTab) return [];
    const counts = new Map<string, number>();
    for (const item of itemsInActiveTab) {
      const cat = (item.therapeuticClass || '').trim();
      if (!cat) continue;
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'))
      .map(([cat]) => ({
        id: `mat_cat:${cat}`,
        label: cat,
      }));
  }, [isMaterialBinTab, itemsInActiveTab]);

  const STUDIO_QUICK_FILTER_OPTIONS = useMemo(() => {
    if (isMaterialBinTab) {
      return [
        { id: 'all', label: 'Todos' },
        { id: 'medicamentos', label: 'Medicamentos' },
        ...materialCategoryFilterOptions,
      ];
    }
    if (activeCategoryTab === 'bins_medicamentos') {
      return [
        { id: 'all', label: 'Todos' },
        { id: 'pronto_socorro', label: 'Padrão Pronto Socorro' },
        { id: 'via_oral_topico', label: 'Via Oral + Tópico' },
        { id: 'injetaveis', label: 'Injetáveis' },
        { id: 'antimicrobianos', label: 'Antimicrobianos' },
        { id: 'psicotropicos', label: 'Psicotrópicos' },
      ];
    }
    return [
      { id: 'all', label: 'Todos' },
      { id: 'via_oral_topico', label: 'Via Oral + Tópico' },
      { id: 'comprimidos_comuns', label: 'Comprimidos comuns' },
      { id: 'solucoes_orais', label: 'Soluções orais' },
      { id: 'topicos', label: 'Tópicos' },
      { id: 'injetaveis', label: 'Injetáveis' },
      { id: 'antimicrobianos', label: 'Antimicrobianos' },
      { id: 'psicotropicos', label: 'Psicotrópicos' },
    ];
  }, [isMaterialBinTab, activeCategoryTab, materialCategoryFilterOptions]);

  const studioSourceItems = useMemo(() => {
    if (isMaterialBinTab && studioQuickFilter === 'medicamentos') {
      return medicationItemsPool;
    }
    return itemsInActiveTab;
  }, [isMaterialBinTab, studioQuickFilter, medicationItemsPool, itemsInActiveTab]);

  const filteredStudioItems = useMemo(() => {
    const q = normalizeSearchText(studioSearchQuery);
    return studioSourceItems.filter((m) => {
      if (!matchesStudioQuickFilter(m, studioQuickFilter, activeCategoryTab)) {
        return false;
      }
      return matchesMedicationSearch(m, q, true);
    });
  }, [studioSourceItems, studioQuickFilter, studioSearchQuery, activeCategoryTab]);

  const activeMedication = useMemo(
    () =>
      medications.find((m) => m.id === activeMedId) ||
      studioSourceItems[0] ||
      itemsInActiveTab[0] ||
      medications[0],
    [medications, activeMedId, studioSourceItems, itemsInActiveTab]
  );

  // Limpa materiais mesclados ao trocar o item principal selecionado
  useEffect(() => {
    setMergedMaterialIds([]);
    setMergeSearchQuery('');
    setIsMergeDropdownOpen(false);
  }, [activeMedId]);

  // Fecha o seletor de mesclagem ao clicar fora
  useEffect(() => {
    if (!isMergeDropdownOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        mergeBoxRef.current &&
        !mergeBoxRef.current.contains(event.target as Node)
      ) {
        setIsMergeDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isMergeDropdownOpen]);

  const mergedMaterialEntries: MergedMaterialEntry[] = useMemo(() => {
    if (!isMaterialBinTab || mergedMaterialIds.length === 0) return [];
    const byId = new Map<string, MedicationItem>(
      medications.map((m) => [m.id, m])
    );
    const list: MergedMaterialEntry[] = [];
    for (const id of mergedMaterialIds) {
      if (id === activeMedication.id) continue;
      const found = byId.get(id);
      if (found) {
        list.push({
          id: found.id,
          code: found.code,
          dcbName: found.dcbName,
          concentration: found.concentration,
          therapeuticClass: found.therapeuticClass,
        });
      }
    }
    return list;
  }, [isMaterialBinTab, mergedMaterialIds, medications, activeMedication.id]);

  const effectiveActiveMedication: MedicationItem = useMemo(() => {
    if (!isMaterialBinTab || mergedMaterialEntries.length === 0) {
      return activeMedication;
    }
    return {
      ...activeMedication,
      mergedMaterials: mergedMaterialEntries,
    };
  }, [activeMedication, isMaterialBinTab, mergedMaterialEntries]);

  const availableMaterialsToMerge = useMemo(() => {
    if (!isMaterialBinTab) return [];
    const excluded = new Set([activeMedication.id, ...mergedMaterialIds]);
    const q = normalizeSearchText(mergeSearchQuery);
    const mergePool =
      studioQuickFilter === 'medicamentos' ? medicationItemsPool : itemsInActiveTab;
    return mergePool
      .filter((m) => {
        if (excluded.has(m.id)) return false;
        return matchesMedicationSearch(m, q, false);
      })
      .slice(0, 40);
  }, [
    isMaterialBinTab,
    studioQuickFilter,
    medicationItemsPool,
    itemsInActiveTab,
    activeMedication.id,
    mergedMaterialIds,
    mergeSearchQuery,
  ]);

  const activeTemplateSpec =
    LABEL_TEMPLATES.find((t) => t.id === config.templateId) ||
    LABEL_TEMPLATES[0];

  const currentWidthMm =
    config.templateId === 'custom'
      ? config.customWidthMm
      : activeTemplateSpec.widthMm;
  const currentHeightMm =
    config.templateId === 'custom'
      ? config.customHeightMm
      : activeTemplateSpec.heightMm;

  const previewCopiesCount = 1;

  // Sempre que a aba, modelo ou dimensão da etiqueta mudar, ativa o ajuste automático de zoom para mostrar a etiqueta inteira
  useEffect(() => {
    setIsManualZoom(false);
  }, [activeCategoryTab, config.templateId, currentWidthMm, currentHeightMm]);

  // Calcula automaticamente o zoom ideal para que a etiqueta inteira caiba visível dentro do quadro compacto de pré-visualização
  useEffect(() => {
    const el = previewStageRef.current;
    if (!el || isManualZoom) return;

    let lastClientWidth = -1;

    const computeStageFitZoom = (force = false) => {
      const stageEl = previewStageRef.current;
      if (!stageEl) return;
      if (!force && stageEl.clientWidth === lastClientWidth) return;
      lastClientWidth = stageEl.clientWidth;

      const availW = Math.max(160, stageEl.clientWidth - 24);
      const availH = 280;
      const labelW = Math.max(1, currentWidthMm * MM_TO_PX);
      const totalCopiesH = Math.max(
        1,
        (currentHeightMm * previewCopiesCount + (previewCopiesCount - 1) * 2) *
          MM_TO_PX
      );
      const rawScale = Math.min(
        availW / labelW,
        availH / totalCopiesH,
        1.8
      );
      const fitted = Math.max(0.35, Math.floor(rawScale * 100) / 100);
      setCanvasZoom(fitted);
    };

    computeStageFitZoom(true);
    const ro = new ResizeObserver(() => computeStageFitZoom(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [
    isManualZoom,
    activeCategoryTab,
    config.templateId,
    currentWidthMm,
    currentHeightMm,
    previewCopiesCount,
  ]);

  // Mantém a etiqueta centralizada horizontalmente e posicionada na parte superior da pré-visualização
  useEffect(() => {
    const centerPreviewScroll = () => {
      const el = previewStageRef.current;
      if (!el) return;
      el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
      el.scrollTop = 0;
    };
    centerPreviewScroll();
    const rafId = window.requestAnimationFrame(centerPreviewScroll);
    window.addEventListener('resize', centerPreviewScroll);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', centerPreviewScroll);
    };
  }, [
    canvasZoom,
    activeMedId,
    activeCategoryTab,
    config.templateId,
    currentWidthMm,
    currentHeightMm,
  ]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3400);
  };

  /**
   * Alterna entre as 4 abas principais:
   * 1) Fracionamento
   * 2) Bins de Medicamentos
   * 3) Bins de Materiais (Azul)
   * 4) Bins de Materiais (Preto)
   */
  const handleSelectCategoryTab = (tabId: WorkspaceCategoryTab) => {
    setActiveCategoryTab(tabId);
    setActiveView(tabId);
    setShowAllGalleryCards(false);
    setStudioQuickFilter('all');
    setLabelQuantityToAdd(tabId === 'fracionamento' ? 30 : 1);

    const tabMeta =
      WORKSPACE_CATEGORY_TABS.find((t) => t.id === tabId) ||
      WORKSPACE_CATEGORY_TABS[0];

    const itemsForTab = getItemsForCategoryTab(medications, tabId);
    if (
      itemsForTab.length > 0 &&
      !itemsForTab.some((m) => m.id === activeMedId)
    ) {
      setActiveMedId(itemsForTab[0].id);
    }

    const defaultSpec = LABEL_TEMPLATES.find(
      (t) => t.id === tabMeta.defaultTemplateId
    );

    setConfig((prev) => ({
      ...prev,
      templateId: tabMeta.defaultTemplateId,
      fractionationColorScheme: 'auto',
      customWidthMm: defaultSpec ? defaultSpec.widthMm : prev.customWidthMm,
      customHeightMm: defaultSpec ? defaultSpec.heightMm : prev.customHeightMm,
      binColorTheme:
        tabId === 'bins_materiais_azul'
          ? 'cesto_azul'
          : tabId === 'bins_materiais_preto'
          ? 'bin_preto'
          : 'clinical_auto',
    }));
  };

  const updateConfig = (partial: Partial<LabelRenderConfig>) => {
    setConfig((prev) => ({ ...prev, ...partial }));
  };

  const updateActiveMedication = (partial: Partial<MedicationItem>) => {
    const updatedItem: MedicationItem = { ...activeMedication, ...partial };
    saveMedicationVariableFields(activeMedication.id, partial);

    setMedications((prev) =>
      prev.map((m) => (m.id === activeMedication.id ? updatedItem : m))
    );
    setPrintQueue((prev) => {
      if (!prev.some((q) => q.medication.id === activeMedication.id)) {
        return prev;
      }
      return prev.map((q) =>
        q.medication.id === activeMedication.id
          ? { ...q, medication: { ...q.medication, ...partial } }
          : q
      );
    });
  };

  const handleAddToQueue = (
    templateId: BinTemplateId = config.templateId,
    quantity = 1,
    generateKanbanPair = false,
    med: MedicationItem = activeMedication
  ) => {
    const newItem: PrintQueueItem = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      medication: {
        ...med,
        ...(med.mergedMaterials?.length
          ? { mergedMaterials: med.mergedMaterials.map((m) => ({ ...m })) }
          : {}),
      },
      templateId,
      customWidthMm: config.customWidthMm,
      customHeightMm: config.customHeightMm,
      quantity,
      generateKanbanPair,
    };
    setPrintQueue((prev) => [...prev, newItem]);
    const tpl = LABEL_TEMPLATES.find((t) => t.id === templateId);
    const mergedLabel = med.mergedMaterials?.length
      ? `${med.dcbName} + ${med.mergedMaterials.map((m) => m.dcbName).join(' + ')}`
      : med.dcbName;
    showToast(
      `Adicionado à fila: ${mergedLabel} (${tpl?.shortName || templateId}) × ${
        generateKanbanPair ? `${quantity * 2} (Par Bin 1+2)` : quantity
      }`
    );
  };

  const handleTriggerPrint = () => {
    setIsPrintModalOpen(true);
  };

  // Calculate total physical labels in queue
  const totalPhysicalLabelsInQueue = useMemo(
    () =>
      printQueue.reduce(
        (acc, item) =>
          acc + item.quantity * (item.generateKanbanPair ? 2 : 1),
        0
      ),
    [printQueue]
  );

  // Build printable labels lazily only while the print modal is open
  const printableLabels = useMemo(() => {
    if (!isPrintModalOpen) return [];
    const list: {
      key: string;
      medication: MedicationItem;
      templateId: BinTemplateId;
      customWidthMm: number;
      customHeightMm: number;
      kanbanBin: 1 | 2;
    }[] = [];

    if (printQueue.length > 0) {
      printQueue.forEach((qItem) => {
        for (let i = 0; i < qItem.quantity; i++) {
          if (qItem.generateKanbanPair) {
            list.push({
              key: `${qItem.id}-${i}-b1`,
              medication: qItem.medication,
              templateId: qItem.templateId,
              customWidthMm: qItem.customWidthMm,
              customHeightMm: qItem.customHeightMm,
              kanbanBin: 1,
            });
            list.push({
              key: `${qItem.id}-${i}-b2`,
              medication: qItem.medication,
              templateId: qItem.templateId,
              customWidthMm: qItem.customWidthMm,
              customHeightMm: qItem.customHeightMm,
              kanbanBin: 2,
            });
          } else {
            list.push({
              key: `${qItem.id}-${i}`,
              medication: qItem.medication,
              templateId: qItem.templateId,
              customWidthMm: qItem.customWidthMm,
              customHeightMm: qItem.customHeightMm,
              kanbanBin: qItem.medication.kanbanBinNumber || 1,
            });
          }
        }
      });
    } else {
      list.push({
        key: 'single-active-print',
        medication: effectiveActiveMedication,
        templateId: config.templateId,
        customWidthMm: config.customWidthMm,
        customHeightMm: config.customHeightMm,
        kanbanBin: effectiveActiveMedication.kanbanBinNumber || 1,
      });
    }
    return list;
  }, [isPrintModalOpen, printQueue, effectiveActiveMedication, config]);

  return (
    <div className="app-print-root min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* TOP BAR CONTRACT: 3 Zones separated by gap-8 on desktop, 2-row responsive on mobile/tablet (No-Print) */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-6 py-2 flex flex-wrap xl:flex-nowrap items-center justify-between gap-x-3 gap-y-2 xl:gap-8">
        {/* Zone 1: Brand logo + wordmark */}
        <a
          href="#fracionamento"
          onClick={(e) => {
            e.preventDefault();
            handleSelectCategoryTab('fracionamento');
          }}
          className="inline-flex items-center gap-3 whitespace-nowrap shrink-0 group"
        >
          <span className="app-brand-logo-surface w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-white border border-slate-200/80 p-0.5 flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
            <img
              src="./assets/images/logo.png"
              alt="Logo HMQ Label System"
              className="w-full h-full object-contain scale-110"
            />
          </span>
          <span className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 font-display group-hover:text-sky-700 transition-colors">
            HMQ LABEL SYSTEM
          </span>
        </a>

        {/* Zone 2: The 4 Requested Label Type Tabs (full-width scrollable row on mobile/tablet, inline on xl+) */}
        <nav
          aria-label="Tipos de etiqueta"
          className="order-3 xl:order-none w-full xl:w-auto flex items-center gap-4 sm:gap-5 text-xs sm:text-sm font-medium text-slate-600 overflow-x-auto border-t border-slate-100 pt-2 xl:border-t-0 xl:pt-0"
        >
          {WORKSPACE_CATEGORY_TABS.map((tab) => {
            const isTabActive = activeView === tab.id;
            const count = tabCounts[tab.id];
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectCategoryTab(tab.id)}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isTabActive
                    ? 'border-sky-700 text-slate-900 font-semibold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {tab.title} ({count})
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Check Update + Theme Switcher + Edit Queue + Primary Print Action */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCheckForUpdates}
            disabled={
              desktopUpdateState.status === 'checking' ||
              desktopUpdateState.status === 'downloading' ||
              desktopUpdateState.status === 'installing'
            }
            title={
              desktopUpdateState.status === 'downloaded'
                ? `Instalar atualização v${desktopUpdateState.version || ''} e substituir versão anterior`
                : `Verificar se há atualização no GitHub Releases (versão atual v${appVersion})`
            }
            className={`px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-75 ${
              desktopUpdateState.status === 'downloaded'
                ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
                : desktopUpdateState.status === 'downloading'
                  ? 'bg-sky-50 border-sky-400 text-sky-900'
                  : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-100'
            }`}
          >
            {desktopUpdateState.status === 'checking' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-700" />
                <span className="hidden sm:inline">Verificando...</span>
              </>
            ) : desktopUpdateState.status === 'downloading' ? (
              <>
                <Download className="w-3.5 h-3.5 text-sky-700" />
                <span className="hidden sm:inline font-mono tabular-nums">
                  Baixando {desktopUpdateState.percent ?? 0}%
                </span>
              </>
            ) : desktopUpdateState.status === 'downloaded' ? (
              <>
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  Atualizar{desktopUpdateState.version ? ` v${desktopUpdateState.version}` : ''}
                </span>
              </>
            ) : desktopUpdateState.status === 'installing' ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-sky-700" />
                <span className="hidden sm:inline">Substituindo...</span>
              </>
            ) : (
              <>
                <RefreshCw className="w-3.5 h-3.5 text-sky-700" />
                <span className="hidden md:inline">Verificar atualização</span>
                <span className="hidden sm:inline md:hidden">Atualizar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCycleThemeMode}
            title="Alternar tema da página: Sistema (padrão), Escuro ou Claro"
            className="px-2 sm:px-3 py-1.5 sm:py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            {themeMode === 'dark' ? (
              <>
                <Moon className="w-3.5 h-3.5 text-sky-600" />
                <span className="hidden sm:inline">Tema: Escuro</span>
              </>
            ) : themeMode === 'light' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-500" />
                <span className="hidden sm:inline">Tema: Claro</span>
              </>
            ) : (
              <>
                <Monitor className="w-3.5 h-3.5 text-sky-700" />
                <span className="hidden sm:inline">Tema: Sistema</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (activeView === 'catalog_queue') {
                setActiveView(activeCategoryTab);
              } else {
                setActiveView('catalog_queue');
              }
            }}
            title="Abrir e editar itens da fila de impressão"
            className={`px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
              activeView === 'catalog_queue'
                ? 'bg-sky-50 border-sky-600 text-sky-900'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span className="sm:hidden">Fila</span>
            <span className="hidden sm:inline">Editar Fila</span>
            {printQueue.length > 0 && (
              <span className="font-mono tabular-nums">({printQueue.length})</span>
            )}
          </button>

          <button
            type="button"
            onClick={handleTriggerPrint}
            className="px-2.5 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Imprimir ({totalPhysicalLabelsInQueue || 1})</span>
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-lg border border-slate-700 flex items-center gap-2 text-xs font-medium">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Desktop Auto-Update Banner (Electron / GitHub Releases) */}
      {(desktopUpdateState.status === 'downloading' ||
        desktopUpdateState.status === 'downloaded' ||
        desktopUpdateState.status === 'installing' ||
        desktopUpdateState.status === 'error') && (
        <div className="no-print fixed bottom-5 left-5 z-50 w-[340px] max-w-[calc(100vw-2.5rem)] bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-sky-500/40 space-y-2.5 text-xs">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1 space-y-1">
              {desktopUpdateState.status === 'downloading' && (
                <>
                  <p className="font-semibold flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>
                      Baixando atualização
                      {desktopUpdateState.version
                        ? ` v${desktopUpdateState.version}`
                        : ''}
                    </span>
                  </p>
                  <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-400 transition-all duration-200"
                      style={{
                        width: `${Math.min(100, Math.max(0, desktopUpdateState.percent ?? 0))}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-300 font-mono tabular-nums">
                    {desktopUpdateState.percent ?? 0}%
                    {desktopUpdateState.total && desktopUpdateState.total > 0
                      ? ` • ${((desktopUpdateState.transferred || 0) / (1024 * 1024)).toFixed(1)} MB / ${(desktopUpdateState.total / (1024 * 1024)).toFixed(1)} MB`
                      : ''}
                  </p>
                </>
              )}

              {desktopUpdateState.status === 'downloaded' && (
                <>
                  <p className="font-semibold text-emerald-300">
                    Atualização
                    {desktopUpdateState.version
                      ? ` v${desktopUpdateState.version}`
                      : ''}{' '}
                    baixada!
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {desktopUpdateState.autoInstallSeconds != null
                      ? `Substituindo a versão anterior automaticamente em ${desktopUpdateState.autoInstallSeconds}s...`
                      : 'Clique abaixo para substituir a versão anterior e reabrir o aplicativo.'}
                  </p>
                </>
              )}

              {desktopUpdateState.status === 'installing' && (
                <p className="font-semibold flex items-center gap-2 text-sky-300">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>Substituindo a versão anterior e reiniciando...</span>
                </p>
              )}

              {desktopUpdateState.status === 'error' && (
                <>
                  <p className="font-semibold text-amber-300">
                    Não foi possível atualizar
                  </p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {desktopUpdateState.message ||
                      'Erro ao consultar o GitHub Releases.'}
                  </p>
                </>
              )}
            </div>

            {desktopUpdateState.status !== 'installing' && (
              <button
                type="button"
                onClick={() => setDesktopUpdateState({ status: 'idle' })}
                className="p-1 text-slate-400 hover:text-white rounded transition-colors shrink-0"
                title="Fechar aviso"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {desktopUpdateState.status === 'downloaded' && (
            <div className="flex items-center justify-end gap-2">
              {desktopUpdateState.autoInstallSeconds != null && (
                <button
                  type="button"
                  onClick={() =>
                    setDesktopUpdateState((prev) => ({
                      ...prev,
                      autoInstallSeconds: null,
                    }))
                  }
                  className="px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold transition-colors"
                >
                  Depois
                </button>
              )}
              <button
                type="button"
                onClick={() => window.hmqUpdater?.installUpdate()}
                className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-bold whitespace-nowrap transition-colors"
              >
                Substituir agora
              </button>
            </div>
          )}

          {desktopUpdateState.status === 'error' && (
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={handleCheckForUpdates}
                className="px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-white font-semibold transition-colors flex items-center gap-1.5"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Tentar novamente</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Print Preview, 1:1 mm PDF Export & Direct Print Modal */}
      {isPrintModalOpen && (
        <PrintPreviewModal
          isOpen={isPrintModalOpen}
          onClose={() => {
            setIsPrintModalOpen(false);
            setModalPrintableLabels(null);
          }}
          activeMedication={effectiveActiveMedication}
          queue={printQueue}
          config={config}
          onUpdateConfig={updateConfig}
          onNotify={showToast}
          onResolvedLabelsChange={setModalPrintableLabels}
        />
      )}

      {/* MAIN WORKSPACE CONTENT (No-Print) */}
      <main className="no-print flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-6 py-4 sm:py-5 space-y-5">
        {activeView !== 'catalog_queue' ? (
          <div className="space-y-5">
            {/* STUDIO WORKBENCH FOR THE ACTIVE TAB */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* LEFT PANEL (4 cols): Items in this Tab */}
              <aside className="lg:col-span-4 flex flex-col">
                {/* Active Item in Current Tab + G-HOSP Search */}
                <div className="bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden flex flex-col h-full">
                  {/* Standardized Card Header */}
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 min-h-[48px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        style={{ backgroundColor: activeTabMeta.dotColorHex }}
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                      />
                      <label className="text-xs font-bold text-slate-900 tracking-tight truncate">
                        Lista MATMED
                      </label>
                    </div>
                  </div>

                  {/* Standardized Card Body */}
                  <div className="p-4 space-y-3.5 flex-1 flex flex-col">
                    {/* Search Input & Clinical Quick Filters */}
                    <div className="space-y-2">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={studioSearchQuery}
                          onChange={(e) => setStudioSearchQuery(e.target.value)}
                          placeholder={
                            isMaterialBinTab && studioQuickFilter !== 'medicamentos'
                              ? 'Buscar material, medida, categoria ou cód. G-HOSP...'
                              : 'Buscar medicamento, dose ou cód. G-HOSP...'
                          }
                          className="w-full h-8 pl-8 pr-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {STUDIO_QUICK_FILTER_OPTIONS.map((flt) => {
                          const isActive = studioQuickFilter === flt.id;
                          return (
                            <button
                              key={flt.id}
                              type="button"
                              onClick={() => {
                                setStudioQuickFilter(flt.id);
                                setShowAllGalleryCards(false);
                                const nextPool =
                                  isMaterialBinTab && flt.id === 'medicamentos'
                                    ? medicationItemsPool
                                    : itemsInActiveTab;
                                const normalizedStudioQuery =
                                  normalizeSearchText(studioSearchQuery);
                                const firstMatch = nextPool.find(
                                  (item) =>
                                    matchesStudioQuickFilter(
                                      item,
                                      flt.id,
                                      activeCategoryTab
                                    ) &&
                                    matchesMedicationSearch(
                                      item,
                                      normalizedStudioQuery,
                                      true
                                    )
                                );
                                if (firstMatch) {
                                  setActiveMedId(firstMatch.id);
                                }
                              }}
                              className={`px-2 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                isActive
                                  ? 'bg-sky-700 text-white border-sky-800 shadow-2xs'
                                  : flt.id === 'medicamentos'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100 hover:text-emerald-950'
                                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200 hover:text-slate-900'
                              }`}
                            >
                              {flt.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* List of items */}
                    <div className="space-y-1.5 max-h-[560px] overflow-y-auto pr-1 flex-1">
                      {filteredStudioItems.map((m) => {
                        const isSelected = m.id === activeMedication.id;
                        const itemControl = resolveMedicationControlStatus(m);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setActiveMedId(m.id)}
                            className={`w-full text-left px-3 py-2 rounded-md border transition-colors flex items-center justify-between gap-2 ${
                              isSelected
                                ? 'bg-sky-50 border-sky-600 text-slate-900 shadow-2xs'
                                : 'bg-slate-50/70 border-slate-200 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-bold text-slate-900 truncate flex items-center gap-1.5">
                                {m.isHighAlert && (
                                  <MavHighAlertSignIcon className="w-4 h-4" />
                                )}
                                <span className="truncate">
                                  {m.code ? `${m.code}: ` : ''}
                                  <ScientificNameText text={m.dcbName} />
                                </span>
                                {itemControl.isControlled &&
                                  itemControl.listCode && (
                                    <span className="shrink-0 text-[9.5px] font-extrabold uppercase px-1.5 py-0.2 rounded bg-red-100 text-red-900 border border-red-300">
                                      {itemControl.listCode}
                                    </span>
                                  )}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                <strong>{m.concentration}</strong>
                                {m.commercialName
                                  ? ` · ${m.commercialName}`
                                  : ''}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </aside>

              {/* CENTER PANEL (4 cols): Clinical, Logistics & Safety Inspector */}
              <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl shadow-2xs overflow-hidden flex flex-col h-full">
                {/* Standardized Card Header */}
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 min-h-[48px]">
                  <button
                    type="button"
                    onClick={() => setInspectorTab('clinical')}
                    className="flex items-center gap-2 text-xs font-bold text-slate-900 tracking-tight whitespace-nowrap"
                  >
                    <Edit3 className="w-4 h-4 text-sky-700 shrink-0" />
                    <span>Edite as informações</span>
                  </button>
                  <label className="flex items-center gap-1.5 font-mono text-[11px] font-semibold text-slate-600 bg-white border border-slate-300 focus-within:border-sky-600 focus-within:ring-2 focus-within:ring-sky-600/20 px-2 py-0.5 rounded-md transition-colors">
                    <span className="text-slate-500 select-none">Cód.</span>
                    <input
                      type="text"
                      value={activeMedication.code}
                      onChange={(e) =>
                        updateActiveMedication({ code: e.target.value })
                      }
                      placeholder="Editar"
                      aria-label="Código hospitalar"
                      className="w-16 bg-transparent text-slate-900 font-bold tabular-nums focus:outline-none text-right placeholder:font-normal placeholder:text-slate-400"
                    />
                  </label>
                </div>

                {/* Standardized Inspector Body */}
                <div className="p-4 space-y-3.5 flex-1">
                  {inspectorTab === 'clinical' && (
                    <div className="space-y-3.5">
                      {/* Aba / Coluna & Tipo de Registro */}
                      <div className="grid grid-cols-2 gap-2.5 pb-3 border-b border-slate-200">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Aba / Coluna do Item
                          </label>
                          <select
                            value={
                              activeMedication.tabCategory || 'fracionamento'
                            }
                            onChange={(e) => {
                              const nextTab = e.target
                                .value as WorkspaceCategoryTab;
                              updateActiveMedication({ tabCategory: nextTab });
                            }}
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          >
                            {WORKSPACE_CATEGORY_TABS.map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.title}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Tipo de Registro
                          </label>
                          <select
                            value={activeMedication.itemType || 'Medicamento'}
                            onChange={(e) =>
                              updateActiveMedication({
                                itemType: e.target.value as
                                  | 'Medicamento'
                                  | 'Material Hospitalar',
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          >
                            <option value="Medicamento">Medicamento</option>
                            <option value="Material Hospitalar">
                              Material Hospitalar
                            </option>
                          </select>
                        </div>
                      </div>

                      {/* 1. Medicamento / Material, Código & Dose */}
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            {activeMedication.itemType === 'Material Hospitalar'
                              ? 'Descrição do Material / Insumo'
                              : 'Princípio Ativo (DCB — sem nomes comerciais)'}
                          </label>
                          <input
                            type="text"
                            value={activeMedication.dcbName}
                            onChange={(e) => {
                              const nextDcb = e.target.value;
                              const in199 = resolveAnvisaIn199TallMan(nextDcb);
                              const detected344 =
                                detectPortaria344ListByDcb(nextDcb);
                              updateActiveMedication({
                                dcbName: nextDcb,
                                tallManName: in199.matched
                                  ? in199.tallManName
                                  : nextDcb,
                                isLasa: in199.matched,
                                ...(detected344
                                  ? {
                                      isControlled: true,
                                      controlledList: detected344,
                                    }
                                  : {}),
                              });
                            }}
                            className="w-full h-8 px-2.5 text-xs font-bold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                        </div>
                        <div className="grid grid-cols-12 gap-2.5">
                          <div className="col-span-5">
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Código (G-HOSP / MV)
                            </label>
                            <input
                              type="text"
                              value={activeMedication.code}
                              onChange={(e) =>
                                updateActiveMedication({ code: e.target.value })
                              }
                              placeholder="Ex: 392"
                              className="w-full h-8 px-2.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-md text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                            />
                          </div>
                          <div className="col-span-7">
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Dose / Medida
                            </label>
                            <input
                              type="text"
                              value={activeMedication.concentration}
                              onChange={(e) =>
                                updateActiveMedication({
                                  concentration: e.target.value,
                                  isCustomConcentration: true,
                                })
                              }
                              placeholder="Ex: 500 mg / 20G"
                              className="w-full h-8 px-2.5 text-xs font-extrabold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                            />
                          </div>
                        </div>
                      </div>

                      {/* 1b. Nomes Comerciais Brasileiros (Referência / Similares — máx. 3) */}
                      {activeMedication.itemType !== 'Material Hospitalar' && (
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-slate-700">
                              Nomes Comerciais (Referência / Similares — máx. 3)
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const suggested = resolveBrazilianCommercialNames(
                                  stripCommercialNamesFromDcb(
                                    activeMedication.dcbName
                                  ),
                                  activeMedication.pharmaceuticalForm,
                                  activeMedication.itemType
                                );
                                updateActiveMedication({
                                  commercialName:
                                    limitCommercialNamesToThree(suggested),
                                });
                              }}
                              className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1"
                            >
                              <Wand2 className="w-3 h-3" />
                              Sugerir Ref./Similar
                            </button>
                          </div>
                          <input
                            type="text"
                            value={activeMedication.commercialName}
                            onChange={(e) =>
                              updateActiveMedication({
                                commercialName: e.target.value,
                              })
                            }
                            onBlur={(e) => {
                              const limited = limitCommercialNamesToThree(
                                e.target.value
                              );
                              if (limited !== activeMedication.commercialName) {
                                updateActiveMedication({
                                  commercialName: limited,
                                });
                              }
                            }}
                            placeholder="Ex: Novalgina, Anador, Maxalgina"
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                        </div>
                      )}

                      {/* 2. Classe & Forma Farmacêutica */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Classe Terapêutica / Grupo
                          </label>
                          <input
                            type="text"
                            value={activeMedication.therapeuticClass}
                            onChange={(e) =>
                              updateActiveMedication({
                                therapeuticClass: e.target.value,
                              })
                            }
                            placeholder="Ex: Analgésico, Antimicrobiano, Punção"
                            className="w-full h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Forma Farmacêutica / Apresent.
                          </label>
                          <input
                            type="text"
                            list="formas-farmaceuticas-list"
                            value={activeMedication.pharmaceuticalForm}
                            onChange={(e) =>
                              updateActiveMedication({
                                pharmaceuticalForm: e.target.value,
                              })
                            }
                            placeholder="Ex: Comprimido Simples, Unidade Estéril"
                            className="w-full h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                          <datalist id="formas-farmaceuticas-list">
                            <option value="Comprimido Simples" />
                            <option value="Comprimido Revestido" />
                            <option value="Comprimido Sublingual" />
                            <option value="Comprimido / Óvulo Vaginal" />
                            <option value="Cápsula Dura" />
                            <option value="Suspensão Oral em Seringa" />
                            <option value="Solução para Infusão (Sistema Fechado)" />
                            <option value="Solução Oral Adulto" />
                            <option value="Solução Oral Pediátrica" />
                            <option value="Xarope Adulto" />
                            <option value="Xarope Pediátrico" />
                            <option value="Ampola" />
                            <option value="Frasco-Ampola" />
                            <option value="Unidade Estéril Descartável" />
                            <option value="Envelope Estéril" />
                          </datalist>
                        </div>
                      </div>

                      {/* 3. Tipo de Uso & Uso Adulto ou Pediátrico */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Tipo de Uso (Oral, Vaginal, etc.)
                          </label>
                          <input
                            type="text"
                            list="tipo-de-uso-list"
                            value={activeMedication.route}
                            onChange={(e) =>
                              updateActiveMedication({ route: e.target.value })
                            }
                            placeholder="Ex: Uso Oral, Uso Vaginal..."
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                          <datalist id="tipo-de-uso-list">
                            <option value="Uso Oral" />
                            <option value="Uso Vaginal" />
                            <option value="Uso Sublingual" />
                            <option value="Uso Oral / Sonda Enteral" />
                            <option value="Uso Endovenoso (EV)" />
                            <option value="Uso Intramuscular (IM)" />
                            <option value="Uso Subcutâneo (SC)" />
                            <option value="Uso Tópico / Curativo" />
                          </datalist>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Uso Adulto ou Pediátrico
                          </label>
                          <select
                            value={
                              [
                                'Uso Adulto e Pediátrico',
                                'Uso Adulto',
                                'Uso Pediátrico',
                                'Uso Neonatal e Pediátrico',
                                'Uso Adulto e Pediátrico (acima de 15 anos)',
                              ].includes(activeMedication.targetAudience)
                                ? activeMedication.targetAudience
                                : 'Uso Adulto e Pediátrico'
                            }
                            onChange={(e) =>
                              updateActiveMedication({
                                targetAudience: e.target.value,
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          >
                            <option value="Uso Adulto e Pediátrico">
                              Uso Adulto e Pediátrico
                            </option>
                            <option value="Uso Adulto">Uso Adulto</option>
                            <option value="Uso Pediátrico">
                              Uso Pediátrico
                            </option>
                            <option value="Uso Neonatal e Pediátrico">
                              Uso Neonatal e Pediátrico
                            </option>
                            <option value="Uso Adulto e Pediátrico (acima de 15 anos)">
                              Uso Adulto e Pediátrico (&gt;15 anos)
                            </option>
                          </select>
                        </div>
                      </div>

                      {/* 3b. Dose Máxima Diária */}
                      {activeMedication.itemType !== 'Material Hospitalar' && (
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Dose Máxima Diária (Exibida na etiqueta de fracionamento)
                          </label>
                          <input
                            type="text"
                            value={activeMedication.maxDailyDose || ''}
                            onChange={(e) =>
                              updateActiveMedication({
                                maxDailyDose: e.target.value,
                              })
                            }
                            placeholder="Ex: 4 g ao dia (Adulto), 10 mg ao dia..."
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                        </div>
                      )}

                      {/* 4. Lote (com Autocompletar G-HOSP + Validade automática) e Validade */}
                      <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-slate-900">
                            Dados Variáveis da Etiqueta (Autocompletar Lote & Validade)
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div className="relative">
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Lote
                            </label>
                            <input
                              type="text"
                              autoComplete="off"
                              value={activeMedication.batch}
                              onFocus={() => setIsLotSuggestionsOpen(true)}
                              onBlur={() => {
                                window.setTimeout(
                                  () => setIsLotSuggestionsOpen(false),
                                  160
                                );
                              }}
                              onChange={(e) => {
                                const typedBatch = e.target.value;
                                const trimmedUpper = typedBatch
                                  .trim()
                                  .toUpperCase();
                                const exactLot = (
                                  activeMedication.knownLots || []
                                ).find(
                                  (lot) =>
                                    lot.batch.trim().toUpperCase() ===
                                    trimmedUpper
                                );
                                if (exactLot) {
                                  updateActiveMedication({
                                    batch: exactLot.batch,
                                    expirationDate: exactLot.expirationDate,
                                  });
                                } else {
                                  updateActiveMedication({ batch: typedBatch });
                                }
                                setIsLotSuggestionsOpen(true);
                              }}
                              placeholder="Digite ou selecione o lote..."
                              className="w-full h-8 px-2.5 text-xs font-mono font-bold bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                            />

                            {isLotSuggestionsOpen &&
                              (activeMedication.knownLots?.length || 0) > 0 &&
                              (() => {
                                const query = normalizeSearchText(
                                  activeMedication.batch
                                );
                                const matchingLots: MedicationLotOption[] = (
                                  activeMedication.knownLots || []
                                ).filter(
                                  (lot) =>
                                    !query ||
                                    normalizeSearchText(lot.batch).includes(
                                      query
                                    )
                                );
                                if (matchingLots.length === 0) return null;
                                return (
                                  <div className="absolute left-0 top-full mt-1 w-64 max-h-48 overflow-y-auto bg-white border border-slate-300 rounded-md shadow-lg z-40 divide-y divide-slate-100">
                                    {matchingLots.map((lot, idx) => (
                                      <button
                                        key={`${lot.batch}-${lot.expirationDate}-${idx}`}
                                        type="button"
                                        onMouseDown={(ev) => {
                                          ev.preventDefault();
                                          updateActiveMedication({
                                            batch: lot.batch,
                                            expirationDate: lot.expirationDate,
                                          });
                                          setIsLotSuggestionsOpen(false);
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 hover:bg-sky-50 transition-colors flex items-center justify-between gap-2"
                                      >
                                        <span className="font-mono text-xs font-extrabold text-slate-900">
                                          {lot.batch}
                                        </span>
                                        <span className="font-mono text-[10.5px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-1 rounded tabular-nums">
                                          Validade:{' '}
                                          {formatBrDate(lot.expirationDate)}
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                );
                              })()}
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Validade
                            </label>
                            <input
                              type="date"
                              value={activeMedication.expirationDate}
                              onChange={(e) =>
                                updateActiveMedication({
                                  expirationDate: e.target.value,
                                })
                              }
                              className="w-full h-8 px-2.5 text-xs font-mono bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600 tabular-nums transition-colors"
                            />
                          </div>
                        </div>

                        {(activeMedication.knownLots?.length || 0) > 0 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            <span className="text-[10.5px] font-semibold text-slate-600">
                              Lotes cadastrados:
                            </span>
                            {(activeMedication.knownLots || [])
                              .slice(0, 6)
                              .map((lot, idx) => (
                                <button
                                  key={`chip-${lot.batch}-${idx}`}
                                  type="button"
                                  onClick={() =>
                                    updateActiveMedication({
                                      batch: lot.batch,
                                      expirationDate: lot.expirationDate,
                                    })
                                  }
                                  className={`px-2 py-0.5 text-[10.5px] font-mono rounded-md border transition-colors ${
                                    activeMedication.batch === lot.batch
                                      ? 'bg-sky-700 text-white border-sky-800 font-bold shadow-2xs'
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                                  }`}
                                >
                                  {lot.batch} ({formatBrDate(lot.expirationDate)})
                                </button>
                              ))}
                          </div>
                        )}
                      </div>

                      {/* 5. Responsável & Código G-HOSP */}
                      <div className="pt-3 border-t border-slate-200 space-y-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Responsável
                          </label>
                          <input
                            type="text"
                            value={activeMedication.fractionatedBy}
                            onChange={(e) =>
                              updateActiveMedication({
                                fractionatedBy: e.target.value,
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                        </div>

                        {activeMedication.itemType !== 'Material Hospitalar' && (
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                              Controle Especial — Lista Portaria 344/98 (exibida após o Código)
                            </label>
                            <select
                              value={
                                resolveMedicationControlStatus(activeMedication)
                                  .isControlled
                                  ? resolveMedicationControlStatus(
                                      activeMedication
                                    ).listCode || 'Lista C1'
                                  : 'none'
                              }
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === 'none') {
                                  updateActiveMedication({
                                    isControlled: false,
                                    controlledList: undefined,
                                  });
                                } else {
                                  updateActiveMedication({
                                    isControlled: true,
                                    controlledList: val,
                                  });
                                }
                              }}
                              className="w-full h-8 px-2.5 text-xs font-semibold bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                            >
                              <option value="none">
                                Não sujeito a Controle Especial (Medicamento Comum)
                              </option>
                              {PORTARIA_344_LIST_OPTIONS.map((opt) => (
                                <option key={opt.listCode} value={opt.listCode}>
                                  Controle Especial · {opt.fullDescription}
                                </option>
                              ))}
                            </select>
                          </div>
                        )}

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="text-[11px] font-semibold text-slate-700">
                              Tall Man Lettering (IN nº 199/2022 — ANVISA)
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                const in199 = resolveAnvisaIn199TallMan(
                                  activeMedication.dcbName
                                );
                                updateActiveMedication({
                                  tallManName: in199.matched
                                    ? in199.tallManName
                                    : activeMedication.dcbName,
                                  isLasa: in199.matched,
                                });
                              }}
                              className="text-[11px] font-semibold text-sky-700 hover:text-sky-900 flex items-center gap-1"
                            >
                              <Wand2 className="w-3 h-3" />
                              Aplicar IN 199/2022
                            </button>
                          </div>
                          <input
                            type="text"
                            value={activeMedication.tallManName}
                            onChange={(e) =>
                              updateActiveMedication({
                                tallManName: e.target.value,
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 transition-colors"
                          />
                          <div className="mt-1 text-[10.5px]">
                            {resolveAnvisaIn199TallMan(activeMedication.dcbName)
                              .matched ? (
                              <span className="text-emerald-700 font-semibold">
                                ✓ IFA contemplado no Anexo da IN nº 199/2022 (ANVISA)
                              </span>
                            ) : (
                              <span className="text-slate-500">
                                Não contemplado na IN nº 199/2022 (exibido sem Tall Man Lettering)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {inspectorTab === 'logistics' && (
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          Setor Hospitalar / Farmácia Satélite
                        </label>
                        <input
                          type="text"
                          value={activeMedication.sector}
                          onChange={(e) =>
                            updateActiveMedication({ sector: e.target.value })
                          }
                          className="w-full h-8 px-2.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Corredor / Estante
                          </label>
                          <input
                            type="text"
                            value={activeMedication.aisle}
                            onChange={(e) =>
                              updateActiveMedication({ aisle: e.target.value })
                            }
                            className="w-full h-8 px-2.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Prateleira / Gaveta
                          </label>
                          <input
                            type="text"
                            value={activeMedication.shelf}
                            onChange={(e) =>
                              updateActiveMedication({ shelf: e.target.value })
                            }
                            className="w-full h-8 px-2.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-md"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Posição do Bin / Cesto
                          </label>
                          <input
                            type="text"
                            value={activeMedication.binPosition}
                            onChange={(e) =>
                              updateActiveMedication({
                                binPosition: e.target.value,
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-mono font-bold bg-slate-50 border border-slate-300 rounded-md"
                          />
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200">
                        <label className="block text-xs font-bold text-slate-900 mb-2">
                          Dimensionamento de Estoque Kanban (Unidades no Bin)
                        </label>
                        <div className="grid grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Estoque Mínimo
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={activeMedication.stockMin}
                              onChange={(e) =>
                                updateActiveMedication({
                                  stockMin: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full h-8 px-2.5 text-xs font-mono font-bold text-red-700 bg-slate-50 border border-slate-300 rounded-md tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Ponto de Pedido
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={activeMedication.reorderPoint}
                              onChange={(e) =>
                                updateActiveMedication({
                                  reorderPoint: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full h-8 px-2.5 text-xs font-mono font-bold text-amber-700 bg-slate-50 border border-slate-300 rounded-md tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-slate-600 mb-1">
                              Estoque Máximo
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={activeMedication.stockMax}
                              onChange={(e) =>
                                updateActiveMedication({
                                  stockMax: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full h-8 px-2.5 text-xs font-mono font-bold text-emerald-800 bg-slate-50 border border-slate-300 rounded-md tabular-nums"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Curva ABC (Valor / Giro)
                          </label>
                          <select
                            value={activeMedication.abcCurve}
                            onChange={(e) =>
                              updateActiveMedication({
                                abcCurve: e.target.value as 'A' | 'B' | 'C',
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md"
                          >
                            <option value="A">Curva A (Alto Valor / Giro)</option>
                            <option value="B">Curva B (Intermediário)</option>
                            <option value="C">Curva C (Baixo Custo Unit.)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                            Criticidade Clínica (XYZ)
                          </label>
                          <select
                            value={activeMedication.xyzCurve}
                            onChange={(e) =>
                              updateActiveMedication({
                                xyzCurve: e.target.value as 'X' | 'Y' | 'Z',
                              })
                            }
                            className="w-full h-8 px-2.5 text-xs font-mono bg-slate-50 border border-slate-300 rounded-md"
                          >
                            <option value="Z">Classe Z (Vital / Imprescindível)</option>
                            <option value="Y">Classe Y (Importante)</option>
                            <option value="X">Classe X (Substituível)</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  )}

                  {inspectorTab === 'safety' && (
                    <div className="space-y-2.5">
                      <p className="text-[11px] text-slate-600 mb-2">
                        Sinalizações visuais segundo protocolos do ISMP Brasil, ANVISA RDC 67/2007 e Portaria SVS/MS 344/98:
                      </p>

                      {[
                        {
                          field: 'isHighAlert' as const,
                          title: 'Medicamento de Alta Vigilância (MAV / MPP)',
                          desc: 'Aplica sinalização oficial de Alta Vigilância (triângulo vermelho com mão de parada) e destaque visual na etiqueta.',
                          icon: <MavHighAlertSignIcon className="w-5 h-5" />,
                        },
                        {
                          field: 'isControlled' as const,
                          title: 'Controle Especial — Portaria SVS/MS 344/98',
                          desc: 'Sinaliza psicotrópico/entorpecente com alerta regulatório.',
                          icon: (
                            <Lock className="w-4 h-4 text-slate-900 shrink-0" />
                          ),
                        },
                        {
                          field: 'isThermolabile' as const,
                          title: 'Termolábil (Câmara Fria 2°C a 8°C)',
                          desc: 'Exibe indicador de refrigeração obrigatória (❄ 2°C–8°C).',
                          icon: (
                            <Snowflake className="w-4 h-4 text-sky-600 shrink-0" />
                          ),
                        },
                        {
                          field: 'isPhotosensitive' as const,
                          title: 'Fotossensível (Proteger da Luz)',
                          desc: 'Exibe alerta âmbar para proteção luminosa.',
                          icon: (
                            <SunDim className="w-4 h-4 text-amber-600 shrink-0" />
                          ),
                        },
                        {
                          field: 'isLasa' as const,
                          title: 'Grafia ou Som Semelhante (Alerta LASA)',
                          desc: 'Destaca sílabas críticas em caixa alta sublinhada.',
                          icon: (
                            <Eye className="w-4 h-4 text-slate-800 shrink-0" />
                          ),
                        },
                        {
                          field: 'isFallRisk' as const,
                          title: 'Associado a Risco de Queda',
                          desc: 'Sinaliza protocolo de prevenção de quedas.',
                          icon: (
                            <Activity className="w-4 h-4 text-orange-600 shrink-0" />
                          ),
                        },
                        {
                          field: 'isAntimicrobial' as const,
                          title: 'Antimicrobiano de Uso Restrito (CCIH)',
                          desc: 'Identifica controle de dispensação CCIH.',
                          icon: (
                            <ShieldAlert className="w-4 h-4 text-yellow-600 shrink-0" />
                          ),
                        },
                      ].map((item) => {
                        const checked = activeMedication[item.field];
                        return (
                          <label
                            key={item.field}
                            className={`p-2.5 rounded-md border flex items-start gap-2.5 cursor-pointer transition-colors ${
                              checked
                                ? 'bg-slate-50 border-slate-400'
                                : 'bg-white border-slate-200 hover:bg-slate-50/50'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) =>
                                updateActiveMedication({
                                  [item.field]: e.target.checked,
                                })
                              }
                              className="mt-0.5 rounded accent-sky-700 w-4 h-4 shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                                {item.icon}
                                <span className="truncate">{item.title}</span>
                              </div>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                                {item.desc}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              </aside>

              {/* RIGHT PANEL (4 cols): Calibrated Millimeter Preview Canvas (sticky until gallery) */}
              <section className="lg:col-span-4 flex flex-col self-start lg:sticky lg:top-[128px] xl:top-[92px] z-20">
                <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden flex flex-col lg:max-h-[calc(100vh-140px)] xl:max-h-[calc(100vh-104px)]">
                  {/* Standardized Card Header */}
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 min-h-[48px] shrink-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <Ruler className="w-4 h-4 text-sky-700 shrink-0" />
                      <span className="text-xs font-bold text-slate-900 tracking-tight truncate">
                        Pré-visualização da etiqueta:
                      </span>
                    </div>

                    {/* Zoom Controls */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="inline-flex items-center h-7 border border-slate-300 rounded-md bg-white overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setIsManualZoom(true);
                            setCanvasZoom((z) =>
                              Math.max(0.5, +(z - 0.15).toFixed(2))
                            );
                          }}
                          className="h-full px-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
                          title="Reduzir zoom"
                        >
                          <ZoomOut className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsManualZoom(false)}
                          className="h-full px-2 text-[11px] font-mono font-semibold text-slate-700 hover:bg-slate-100 tabular-nums border-x border-slate-200 transition-colors"
                          title="Clique para ajustar o zoom automaticamente e exibir a etiqueta inteira"
                        >
                          {Math.round(canvasZoom * 100)}%
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsManualZoom(true);
                            setCanvasZoom((z) =>
                              Math.min(2.5, +(z + 0.15).toFixed(2))
                            );
                          }}
                          className="h-full px-1.5 text-slate-600 hover:bg-slate-100 transition-colors"
                          title="Ampliar zoom"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Action Bar: Quantity selector & Add to Print Queue */}
                  <div className="px-4 py-3 bg-white border-b border-slate-200 flex flex-col gap-2.5 shrink-0">
                    <div className="flex items-center justify-between gap-3">
                      <label className="text-xs font-semibold text-slate-700 whitespace-nowrap">
                        Quantidade de etiquetas:
                      </label>
                      <div className="inline-flex items-center h-9 border border-slate-300 rounded-md bg-white overflow-hidden shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            setLabelQuantityToAdd((q) => Math.max(1, q - 1))
                          }
                          className="h-full px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Diminuir quantidade"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={500}
                          value={labelQuantityToAdd}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            setLabelQuantityToAdd(
                              Number.isNaN(val) ? 1 : Math.max(1, Math.min(500, val))
                            );
                          }}
                          className="w-14 h-full text-center text-xs font-mono font-bold text-slate-900 bg-white border-x border-slate-300 focus:outline-none tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setLabelQuantityToAdd((q) => Math.min(500, q + 1))
                          }
                          className="h-full px-3 text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Aumentar quantidade"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        handleAddToQueue(
                          config.templateId,
                          Math.max(1, labelQuantityToAdd),
                          false,
                          effectiveActiveMedication
                        )
                      }
                      className="w-full h-9 px-4 text-xs font-semibold bg-sky-700 text-white rounded-md hover:bg-sky-800 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap shadow-2xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Adicionar Etiquetas à Fila de Impressão ({labelQuantityToAdd})
                    </button>

                    {isMaterialBinTab && (
                      <div
                        ref={mergeBoxRef}
                        className="pt-2.5 border-t border-slate-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="merge-material-search"
                            className="text-xs font-semibold text-slate-700"
                          >
                            Mesclar etiqueta com:
                          </label>
                          {mergedMaterialEntries.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setMergedMaterialIds([]);
                                setMergeSearchQuery('');
                              }}
                              className="text-[11px] font-semibold text-red-600 hover:text-red-700 transition-colors"
                            >
                              Limpar ({mergedMaterialEntries.length + 1} itens)
                            </button>
                          )}
                        </div>

                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="merge-material-search"
                            type="text"
                            value={mergeSearchQuery}
                            disabled={mergedMaterialIds.length >= 3}
                            onFocus={() => setIsMergeDropdownOpen(true)}
                            onChange={(e) => {
                              setMergeSearchQuery(e.target.value);
                              setIsMergeDropdownOpen(true);
                            }}
                            placeholder={
                              mergedMaterialIds.length >= 3
                                ? 'Limite de 4 materiais na etiqueta atingido'
                                : 'Selecionar outro material para mesclar...'
                            }
                            className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-600 focus:bg-white disabled:opacity-60 disabled:cursor-not-allowed"
                          />
                          {mergeSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setMergeSearchQuery('')}
                              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                              title="Limpar busca"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {isMergeDropdownOpen && mergedMaterialIds.length < 3 && (
                          <div className="max-h-36 overflow-y-auto border border-slate-300 rounded-md bg-white divide-y divide-slate-100 shadow-xs">
                            {availableMaterialsToMerge.length === 0 ? (
                              <div className="px-2.5 py-2 text-[11px] text-slate-500 text-center">
                                Nenhum material encontrado.
                              </div>
                            ) : (
                              availableMaterialsToMerge.map((mat) => {
                                const cleanMeasure =
                                  /^\s*padr[aã]o\s+hospitalar\s*$/i.test(
                                    mat.concentration || ''
                                  )
                                    ? ''
                                    : (mat.concentration || '').trim();
                                return (
                                  <button
                                    key={mat.id}
                                    type="button"
                                    onClick={() => {
                                      setMergedMaterialIds((prev) =>
                                        prev.includes(mat.id) || prev.length >= 3
                                          ? prev
                                          : [...prev, mat.id]
                                      );
                                      setMergeSearchQuery('');
                                      setIsMergeDropdownOpen(false);
                                    }}
                                    className="w-full px-2.5 py-1.5 text-left hover:bg-sky-50 transition-colors flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0">
                                      <div className="text-[11px] font-semibold text-slate-900 truncate">
                                        {mat.dcbName}
                                        {cleanMeasure ? ` · ${cleanMeasure}` : ''}
                                      </div>
                                      {mat.code && (
                                        <div className="text-[10px] font-mono text-slate-500 truncate">
                                          Cód: {mat.code}
                                        </div>
                                      )}
                                    </div>
                                    <Plus className="w-3.5 h-3.5 text-sky-700 shrink-0" />
                                  </button>
                                );
                              })
                            )}
                          </div>
                        )}

                        {mergedMaterialEntries.length > 0 && (
                          <div className="space-y-1 max-h-24 overflow-y-auto">
                            {mergedMaterialEntries.map((item) => {
                              const cleanMeasure =
                                /^\s*padr[aã]o\s+hospitalar\s*$/i.test(
                                  item.concentration || ''
                                )
                                  ? ''
                                  : (item.concentration || '').trim();
                              return (
                                <div
                                  key={item.id}
                                  className="px-2 py-1 rounded bg-sky-50 border border-sky-200 flex items-center justify-between gap-2 text-[11px]"
                                >
                                  <span className="truncate font-medium text-slate-800">
                                    {item.code ? (
                                      <span className="font-mono font-bold text-sky-800 mr-1">
                                        {item.code}
                                      </span>
                                    ) : null}
                                    {item.dcbName}
                                    {cleanMeasure ? ` (${cleanMeasure})` : ''}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setMergedMaterialIds((prev) =>
                                        prev.filter((id) => id !== item.id)
                                      )
                                    }
                                    className="p-0.5 text-slate-500 hover:text-red-600 rounded shrink-0"
                                    title="Remover material da etiqueta"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Calibrated Millimeter Drafting Stage (single compact label) */}
                  <div
                    ref={previewStageRef}
                    className="canvas-drafting-grid px-3 py-3 min-h-[140px] flex-1 overflow-auto relative flex items-start justify-center"
                  >
                    <div className="w-max mx-auto flex flex-col items-center">
                      <div className="mb-2 flex items-center justify-center gap-2 text-[11px] font-mono text-slate-600 tabular-nums whitespace-nowrap">
                        <span>
                          ← Largura:{' '}
                          {(currentWidthMm / 10)
                            .toFixed(1)
                            .replace('.0', '')
                            .replace('.', ',')}{' '}
                          cm ({currentWidthMm} mm) →
                        </span>
                        <span>·</span>
                        <span>
                          Altura:{' '}
                          {(currentHeightMm / 10)
                            .toFixed(1)
                            .replace('.0', '')
                            .replace('.', ',')}{' '}
                          cm ({currentHeightMm} mm)
                        </span>
                      </div>

                      <div
                        className="shadow-md bg-white shrink-0 overflow-hidden mx-auto"
                        style={{
                          width: `${currentWidthMm * canvasZoom}mm`,
                          height: `${currentHeightMm * canvasZoom}mm`,
                        }}
                      >
                        <HospitalLabelRenderer
                          medication={effectiveActiveMedication}
                          config={config}
                          scale={canvasZoom}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* GALLERY OF ALL LABELS IN THIS TAB ("Coluna de Etiquetas desta Aba") */}
            <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2.5">
                  <span
                    style={{ backgroundColor: activeTabMeta.dotColorHex }}
                    className="w-3.5 h-3.5 rounded-xs shrink-0"
                  />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      GALERIA DE ETIQUETAS
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={filteredStudioItems.length === 0}
                  onClick={() => {
                    const newItems: PrintQueueItem[] = filteredStudioItems.map(
                      (m, idx) => ({
                        id: `q-gallery-${Date.now()}-${idx}`,
                        medication: { ...m },
                        templateId: config.templateId,
                        customWidthMm: currentWidthMm,
                        customHeightMm: currentHeightMm,
                        quantity: 1,
                        generateKanbanPair: false,
                      })
                    );
                    setPrintQueue((prev) => [...prev, ...newItems]);
                    setIsPrintModalOpen(true);
                    showToast(
                      `${newItems.length} etiqueta(s) da galeria enviada(s) para impressão.`
                    );
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-40 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Enviar Etiquetas da Galeria para Impressão (
                  {filteredStudioItems.length})
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {(showAllGalleryCards
                  ? filteredStudioItems
                  : filteredStudioItems.slice(0, 18)
                ).map((med) => {
                  const isActive = med.id === activeMedication.id;
                  return (
                    <div
                      key={med.id}
                      onClick={() => setActiveMedId(med.id)}
                      className={`p-4 rounded-lg border cursor-pointer transition-all flex flex-col justify-between gap-3 ${
                        isActive
                          ? 'border-sky-600 bg-sky-50/30 ring-1 ring-sky-600/30'
                          : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {med.code ? `${med.code}: ` : ''}
                            <ScientificNameText text={med.dcbName} />
                            {med.concentration ? ` — ${med.concentration}` : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setActiveMedId(med.id);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="px-2 py-1 text-[11px] font-semibold bg-white border border-slate-300 rounded text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                          >
                            <Edit3 className="w-3 h-3" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToQueue(
                                config.templateId,
                                activeCategoryTab === 'fracionamento' ? 2 : 1,
                                false,
                                med
                              );
                            }}
                            className="px-2 py-1 text-[11px] font-semibold bg-slate-900 text-white rounded hover:bg-slate-800 flex items-center gap-1"
                          >
                            <Plus className="w-3 h-3" />
                            Fila
                          </button>
                        </div>
                      </div>

                      <AutoFitLabelPreviewBox
                        medication={med}
                        config={config}
                        widthMm={currentWidthMm}
                        heightMm={currentHeightMm}
                      />
                    </div>
                  );
                })}
              </div>

              {filteredStudioItems.length > 18 && (
                <div className="pt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllGalleryCards((prev) => !prev)}
                    className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 border border-slate-300 rounded-md hover:bg-slate-200 transition-colors"
                  >
                    {showAllGalleryCards
                      ? 'Recolher galeria (mostrar primeiros 18)'
                      : `Mostrar todas as ${filteredStudioItems.length} etiquetas selecionadas`}
                  </button>
                </div>
              )}
            </section>
          </div>
        ) : (
          /* FILA DE IMPRESSÃO */
          <div className="space-y-4">
            <PrintQueueView
              queue={printQueue}
              config={config}
              onUpdateConfig={updateConfig}
              onUpdateQueueItem={(id, partial) =>
                setPrintQueue((prev) =>
                  prev.map((item) =>
                    item.id === id ? { ...item, ...partial } : item
                  )
                )
              }
              onRemoveQueueItem={(id) =>
                setPrintQueue((prev) =>
                  prev.filter((item) => item.id !== id)
                )
              }
              onClearQueue={() => setPrintQueue([])}
              onTriggerPrint={handleTriggerPrint}
              onAddSampleBatch={() => {
                setPrintQueue([
                  {
                    id: `q-sample-1-${Date.now()}`,
                    medication: medications[0],
                    templateId: 'frac_padrao',
                    customWidthMm: 57,
                    customHeightMm: 57,
                    quantity: 2,
                    generateKanbanPair: false,
                  },
                  {
                    id: `q-sample-2-${Date.now()}`,
                    medication: medications[5] || medications[0],
                    templateId: 'bin_med_70x20',
                    customWidthMm: 70,
                    customHeightMm: 20,
                    quantity: 1,
                    generateKanbanPair: false,
                  },
                  {
                    id: `q-sample-3-${Date.now()}`,
                    medication: medications[10] || medications[0],
                    templateId: 'bin_azul_medio',
                    customWidthMm: 74,
                    customHeightMm: 25,
                    quantity: 1,
                    generateKanbanPair: false,
                  },
                  {
                    id: `q-sample-4-${Date.now()}`,
                    medication: medications[14] || medications[0],
                    templateId: 'bin_preto_medio',
                    customWidthMm: 111,
                    customHeightMm: 25,
                    quantity: 1,
                    generateKanbanPair: false,
                  },
                ]);
              }}
            />
          </div>
        )}
      </main>

      {/* DEDICATED PHYSICAL PRINT-ONLY SHEET (Mounted only while print dialog is active) */}
      {isPrintModalOpen && (
        <div className="hidden print-only-sheet">
          <div
            className={`w-full flex ${
              config.printMediaMode === 'a4_sheet'
                ? 'flex-row flex-wrap items-start justify-center content-start'
                : 'flex-col items-center justify-start'
            }`}
            style={{
              gap: '0.6mm',
              padding: 0,
            }}
          >
            {(modalPrintableLabels && modalPrintableLabels.length > 0
              ? modalPrintableLabels.map((entry) => ({
                  key: entry.key,
                  medication: entry.medication,
                  templateId: entry.templateId,
                  customWidthMm: entry.widthMm,
                  customHeightMm: entry.heightMm,
                  kanbanBin: entry.kanbanBin,
                }))
              : printableLabels
            ).map((entry) => (
              <div key={entry.key} className="break-inside-avoid">
                <HospitalLabelRenderer
                  medication={entry.medication}
                  config={{
                    ...config,
                    customWidthMm: entry.customWidthMm,
                    customHeightMm: entry.customHeightMm,
                  }}
                  overrideTemplateId={entry.templateId}
                  overrideKanbanBin={entry.kanbanBin}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
