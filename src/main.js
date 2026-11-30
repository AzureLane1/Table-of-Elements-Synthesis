// Table of Elements Synthesis — Application Controller (Desktop + Mobile App Shell)
import { ELEMENTS, CATEGORIES, CATEGORY_MAP } from './data/elements.js';
import { formatFormulaFromCounts } from './data/compounds.js';
import { GlobeView } from './views/globeView.js';
import { TreeView } from './views/treeView.js';
import { WaveView } from './views/waveView.js';
import { ElementInspector } from './components/inspector.js';
import { SynthesisLab } from './components/synthesisLab.js';

const MOBILE_BREAKPOINT = 860;

const state = {
  view: 'globe',            // 'globe' | 'tree' | 'wave'
  category: 'all',          // 'all' | category id
  metalGroup: 'all',        // 'all' | 'metal' | 'metalloid' | 'nonmetal'
  phase: 'all',             // 'all' | 'Solid' | 'Liquid' | 'Gas'
  search: '',
  pickMode: false,
  labOpen: true,
  filterOpen: false,
  installOpen: false,
  dark: true
};

let deferredInstallPrompt = null;

// Restore saved theme preference (defaults to Space Dark; user can switch to Light anytime)
try {
  const savedTheme = localStorage.getItem('tos-theme');
  if (savedTheme === 'light') state.dark = false;
  else if (savedTheme === 'dark') state.dark = true;
} catch { /* sandboxed iframe fallback */ }

function isMobileViewport() {
  return window.innerWidth <= MOBILE_BREAKPOINT;
}

function applyTheme() {
  document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.setAttribute('aria-pressed', String(state.dark));
    btn.title = state.dark ? 'Switch to light mode' : 'Switch to dark space mode';
  }
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', state.dark ? '#04070E' : '#D9E8F0');
  }
  // Sync native Android status bar when running inside the APK WebView
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.setTheme === 'function') {
      window.AndroidBridge.setTheme(state.dark ? 'dark' : 'light');
    }
  } catch { /* ignore */ }
}

function isElementFilteredIn(el) {
  if (state.category !== 'all' && el.category !== state.category) return false;
  if (state.metalGroup !== 'all' && el.metalGroup !== state.metalGroup) return false;
  if (state.phase !== 'all' && el.phase !== state.phase) return false;
  if (state.search) {
    const q = state.search.toLowerCase();
    const match =
      el.name.toLowerCase().includes(q) ||
      el.symbol.toLowerCase() === q ||
      el.symbol.toLowerCase().startsWith(q) ||
      String(el.number) === q ||
      el.categoryLabel.toLowerCase().includes(q) ||
      el.uses.toLowerCase().includes(q);
    if (!match) return false;
  }
  return true;
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('app-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function registerPWA() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const pwaBtn = document.getElementById('im-pwa-trigger');
    if (pwaBtn) pwaBtn.hidden = false;
  });

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => { /* ignore in dev/sandbox */ });
  }
}

function init() {
  applyTheme();
  registerPWA();

  // Build Category Legend / Filter Chips
  const catBar = document.getElementById('category-chips');
  catBar.innerHTML = `
    <button type="button" class="cat-chip active" data-cat="all">
      <span class="cat-dot cat-dot-all"></span> All Families <span class="cat-count">118</span>
    </button>
    ${CATEGORIES.map(c => {
      const count = ELEMENTS.filter(e => e.category === c.id).length;
      return `
        <button type="button" class="cat-chip" data-cat="${c.id}" style="--chip-color:${c.color}">
          <span class="cat-dot" style="background:${c.color}"></span>
          ${c.label}
          <span class="cat-count">${count}</span>
        </button>
      `;
    }).join('')}
  `;

  let globeView, treeView, waveView;

  const inspector = new ElementInspector(document.getElementById('inspector-root'), {
    onAddToSynthesis: (el) => {
      synthesisLab.addElement(el.symbol, 1);
      if (!isMobileViewport()) openLab();
      showToast(`Added +1 ${el.symbol} (${el.name}) to Lab`);
    },
    onLoadCompound: (comp) => {
      synthesisLab.loadCounts(comp.counts);
      openLab();
      showToast(`Loaded ${comp.name} (${comp.displayFormula})`);
    },
    onOpenChange: () => {
      syncGlobePause();
    },
    onNavigate: (el) => {
      // Only animate globe rotation on desktop when inspector isn't covering the full screen
      if (state.view === 'globe' && !isMobileViewport()) globeView.focusElement(el.number);
    }
  });

  const synthesisLab = new SynthesisLab(document.getElementById('synthesis-root'), {
    onChangeCounts: (counts) => {
      updateLabBadge(counts);
      refreshAllViews();
    },
    onTogglePickMode: (enabled) => {
      state.pickMode = enabled;
      document.body.classList.toggle('pick-mode-active', enabled);
      const banner = document.getElementById('pick-mode-banner');
      if (banner) banner.hidden = !enabled;
      // On mobile, close the Lab drawer immediately when user turns on Pick Mode so they can tap elements!
      if (enabled && isMobileViewport() && state.labOpen) {
        setLabOpen(false);
        showToast('Tap any element to add it to the Lab');
      }
    },
    onInspectElement: (el) => {
      inspector.open(el);
    },
    onCloseMobile: () => {
      setLabOpen(false);
    }
  });

  const handleElementClick = (el, shiftKey) => {
    if (state.pickMode || shiftKey) {
      synthesisLab.addElement(el.symbol, 1);
      if (!isMobileViewport()) openLab();
      showToast(`+1 ${el.symbol} → ${formatFormulaFromCounts(synthesisLab.counts)}`);
    } else {
      inspector.open(el);
    }
  };

  const viewCallbacks = {
    onSelect: handleElementClick,
    isFilteredIn: isElementFilteredIn,
    getSynthesisCount: (sym) => synthesisLab.getCount(sym),
    isDark: () => state.dark
  };

  globeView = new GlobeView(document.getElementById('view-globe'), viewCallbacks);
  treeView = new TreeView(document.getElementById('view-tree'), viewCallbacks);
  waveView = new WaveView(document.getElementById('view-wave'), viewCallbacks);

  function syncGlobePause() {
    if (!globeView) return;
    const overlayOpen =
      inspector.isOpen() ||
      state.filterOpen ||
      state.installOpen ||
      (isMobileViewport() && state.labOpen);
    globeView.setPaused(overlayOpen);
  }

  function refreshAllViews() {
    treeView.refresh();
    waveView.refresh();
    updateMatchCounter();
  }

  function updateMatchCounter() {
    const matched = ELEMENTS.filter(isElementFilteredIn);
    const activeFilterCount =
      (state.category !== 'all' ? 1 : 0) +
      (state.metalGroup !== 'all' ? 1 : 0) +
      (state.phase !== 'all' ? 1 : 0);
    const isFiltered = activeFilterCount > 0 || state.search !== '';

    const strip = document.getElementById('active-filter-strip');
    const counter = document.getElementById('filter-match-count');
    const tagsEl = document.getElementById('active-filter-tags');
    const sheetCount = document.getElementById('filter-sheet-count');
    const sheetReset = document.getElementById('filter-sheet-reset');
    const filterBadge = document.getElementById('filter-active-badge');
    const filterToggle = document.getElementById('filter-toggle-btn');

    if (counter) {
      counter.textContent = isFiltered ? `${matched.length} of 118` : 'All 118 elements';
    }
    if (sheetCount) {
      sheetCount.textContent = isFiltered
        ? `Showing ${matched.length} of 118 elements`
        : 'Showing all 118 elements';
    }
    if (sheetReset) sheetReset.hidden = !isFiltered;

    if (filterBadge) {
      filterBadge.hidden = activeFilterCount === 0;
      filterBadge.textContent = String(activeFilterCount);
    }
    if (filterToggle) {
      filterToggle.classList.toggle('has-active', activeFilterCount > 0);
    }

    if (tagsEl) {
      const tags = [];
      if (state.metalGroup !== 'all') {
        const lbl = state.metalGroup === 'metal' ? 'Metals' : state.metalGroup === 'metalloid' ? 'Metalloids' : 'Nonmetals';
        tags.push(`<span class="afs-tag">${lbl}</span>`);
      }
      if (state.category !== 'all' && CATEGORY_MAP[state.category]) {
        const cat = CATEGORY_MAP[state.category];
        tags.push(`<span class="afs-tag"><span class="afs-dot" style="background:${cat.color}"></span>${cat.label}</span>`);
      }
      if (state.phase !== 'all') {
        tags.push(`<span class="afs-tag">${state.phase}</span>`);
      }
      if (state.search) {
        tags.push(`<span class="afs-tag">“${state.search.replace(/</g, '&lt;')}”</span>`);
      }
      tagsEl.innerHTML = tags.join('');
    }

    if (strip) {
      strip.hidden = !isFiltered;
    }

    // Rotate smoothly to unique search match on Globe
    if (state.view === 'globe' && state.search && matched.length === 1) {
      globeView.focusElement(matched[0].number);
    }
  }

  function updateLabBadge(counts) {
    const formula = formatFormulaFromCounts(counts);
    const desktopBadge = document.getElementById('lab-toggle-badge');
    const mobileBadge = document.getElementById('mobile-lab-badge');
    if (desktopBadge) {
      desktopBadge.textContent = formula || '0';
      desktopBadge.classList.toggle('has-items', Boolean(formula));
    }
    if (mobileBadge) {
      mobileBadge.textContent = formula || '';
      mobileBadge.hidden = !formula;
    }
  }

  function syncMobileBottomNav() {
    document.querySelectorAll('.mbn-btn').forEach(btn => {
      const target = btn.dataset.mobileNav;
      const isActive = (isMobileViewport() && state.labOpen)
        ? target === 'lab'
        : target === state.view;
      btn.classList.toggle('active', isActive);
    });
  }

  function setView(viewName) {
    state.view = viewName;
    document.querySelectorAll('.view-tab').forEach(btn => {
      const active = btn.dataset.view === viewName;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });

    document.getElementById('view-globe').hidden = viewName !== 'globe';
    document.getElementById('view-tree').hidden = viewName !== 'tree';
    document.getElementById('view-wave').hidden = viewName !== 'wave';

    if (viewName === 'globe') {
      globeView.show();
    } else {
      globeView.hide();
    }
    if (viewName === 'wave') {
      waveView.ensureRendered();
    }
    syncMobileBottomNav();
    syncGlobePause();
    refreshAllViews();
  }

  function setLabOpen(open) {
    state.labOpen = open;
    const layout = document.getElementById('workspace-layout');
    const toggleBtn = document.getElementById('lab-toggle-btn');
    layout.classList.toggle('lab-closed', !open);
    if (toggleBtn) {
      toggleBtn.classList.toggle('active', open);
      toggleBtn.setAttribute('aria-expanded', String(open));
    }
    syncMobileBottomNav();
    syncGlobePause();
    setTimeout(() => globeView.resize(), 70);
  }

  function openLab() {
    if (!state.labOpen) setLabOpen(true);
  }

  function setFilterOpen(open) {
    state.filterOpen = open;
    const sheet = document.getElementById('filter-sheet');
    const backdrop = document.getElementById('filter-backdrop');
    const btn = document.getElementById('filter-toggle-btn');
    if (sheet) {
      sheet.hidden = !open;
      requestAnimationFrame(() => sheet.classList.toggle('open', open));
    }
    if (backdrop) backdrop.hidden = !open;
    if (btn) {
      btn.classList.toggle('active', open);
      btn.setAttribute('aria-expanded', String(open));
    }
    syncGlobePause();
  }

  function setInstallOpen(open) {
    state.installOpen = open;
    const modal = document.getElementById('install-modal');
    const backdrop = document.getElementById('install-backdrop');
    if (modal) {
      modal.hidden = !open;
      requestAnimationFrame(() => modal.classList.toggle('open', open));
    }
    if (backdrop) backdrop.hidden = !open;
    syncGlobePause();
  }

  function resetAllFilters() {
    state.category = 'all';
    state.metalGroup = 'all';
    state.phase = 'all';
    state.search = '';
    searchInput.value = '';
    if (searchClearBtn) searchClearBtn.hidden = true;
    syncMetalGroupButtons();
    syncPhaseButtons();
    catBar.querySelectorAll('.cat-chip').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
    refreshAllViews();
  }

  // On narrow screens, start with Synthesis Lab collapsed so the full table/globe takes center stage
  if (window.innerWidth <= 1080) {
    state.labOpen = false;
  }

  // Wire desktop view tabs
  document.querySelectorAll('.view-tab').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  // Wire mobile bottom navigation tabs
  document.querySelectorAll('.mbn-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.mobileNav;
      if (state.filterOpen) setFilterOpen(false);
      if (target === 'lab') {
        setLabOpen(!state.labOpen);
      } else {
        if (state.labOpen && isMobileViewport()) setLabOpen(false);
        setView(target);
      }
    });
  });

  // Wire desktop lab toggle
  document.getElementById('lab-toggle-btn').addEventListener('click', () => {
    setLabOpen(!state.labOpen);
  });

  // Wire Filter Sheet controls
  document.getElementById('filter-toggle-btn').addEventListener('click', () => {
    setFilterOpen(!state.filterOpen);
  });
  document.getElementById('filter-backdrop').addEventListener('click', () => setFilterOpen(false));
  document.getElementById('filter-sheet-close').addEventListener('click', () => setFilterOpen(false));
  document.getElementById('filter-sheet-reset').addEventListener('click', resetAllFilters);

  // Wire Install / Get App button & modal
  document.getElementById('install-app-btn').addEventListener('click', () => {
    setInstallOpen(true);
  });
  document.getElementById('install-backdrop').addEventListener('click', () => setInstallOpen(false));
  document.getElementById('install-modal-close').addEventListener('click', () => setInstallOpen(false));
  document.getElementById('im-pwa-trigger').addEventListener('click', async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const res = await deferredInstallPrompt.userChoice;
    if (res && res.outcome === 'accepted') {
      showToast('App installed!');
      setInstallOpen(false);
    }
    deferredInstallPrompt = null;
  });

  // Wire pick-mode exit button on banner
  document.getElementById('exit-pick-mode').addEventListener('click', () => {
    synthesisLab.setPickMode(false);
  });

  // Wire theme toggle
  document.getElementById('theme-toggle').addEventListener('click', () => {
    state.dark = !state.dark;
    applyTheme();
    try { localStorage.setItem('tos-theme', state.dark ? 'dark' : 'light'); } catch { /* ignore */ }
  });

  // Wire Category Filter Chips
  catBar.querySelectorAll('.cat-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const selected = btn.dataset.cat;
      state.category = (state.category === selected && selected !== 'all') ? 'all' : selected;
      if (state.category !== 'all') {
        state.metalGroup = 'all';
        syncMetalGroupButtons();
      }
      catBar.querySelectorAll('.cat-chip').forEach(b => b.classList.toggle('active', b.dataset.cat === state.category));
      refreshAllViews();
    });
  });

  // Wire Broad Metal / Metalloid / Nonmetal Filters
  function syncMetalGroupButtons() {
    document.querySelectorAll('[data-mgroup]').forEach(b => {
      b.classList.toggle('active', b.dataset.mgroup === state.metalGroup);
    });
  }

  document.querySelectorAll('[data-mgroup]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.metalGroup = btn.dataset.mgroup;
      if (state.metalGroup !== 'all') {
        state.category = 'all';
        catBar.querySelectorAll('.cat-chip').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
      }
      syncMetalGroupButtons();
      refreshAllViews();
    });
  });

  // Wire Phase Filter Pills
  function syncPhaseButtons() {
    document.querySelectorAll('[data-phase]').forEach(b => {
      b.classList.toggle('active', b.dataset.phase === state.phase);
    });
  }

  document.querySelectorAll('[data-phase]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.phase = btn.dataset.phase;
      syncPhaseButtons();
      refreshAllViews();
    });
  });

  // Wire Search Input
  const searchInput = document.getElementById('element-search');
  const searchClearBtn = document.getElementById('search-clear-btn');

  searchInput.addEventListener('input', () => {
    state.search = searchInput.value.trim();
    if (searchClearBtn) searchClearBtn.hidden = !state.search;
    refreshAllViews();
  });

  if (searchClearBtn) {
    searchClearBtn.addEventListener('click', () => {
      state.search = '';
      searchInput.value = '';
      searchClearBtn.hidden = true;
      searchInput.focus();
      refreshAllViews();
    });
  }

  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && state.search) {
      const matched = ELEMENTS.filter(isElementFilteredIn);
      if (matched.length > 0) {
        if (state.view === 'globe') globeView.focusElement(matched[0].number);
        inspector.open(matched[0]);
      }
    } else if (e.key === 'Escape') {
      searchInput.blur();
    }
  });

  // Wire Clear Filters on active strip
  document.getElementById('clear-filters-btn').addEventListener('click', resetAllFilters);

  // Native Android back-button handler (returns true if app consumed back press)
  window.__handleBackButton = () => {
    if (inspector.isOpen()) { inspector.close(); return true; }
    if (state.installOpen) { setInstallOpen(false); return true; }
    if (state.filterOpen) { setFilterOpen(false); return true; }
    if (isMobileViewport() && state.labOpen) { setLabOpen(false); return true; }
    return false;
  };

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === '/') {
      e.preventDefault();
      searchInput.focus();
      return;
    }

    if (e.key === 'Escape') {
      if (inspector.isOpen()) { inspector.close(); return; }
      if (state.installOpen) { setInstallOpen(false); return; }
      if (state.filterOpen) { setFilterOpen(false); return; }
    }

    if (inspector.isOpen() && inspector.currentElement) {
      const num = inspector.currentElement.number;
      if (e.key === 'ArrowLeft' && num > 1) {
        e.preventDefault();
        inspector.open(ELEMENTS[num - 2]);
      } else if (e.key === 'ArrowRight' && num < 118) {
        e.preventDefault();
        inspector.open(ELEMENTS[num]);
      }
      return;
    }

    if (e.key === '1') setView('globe');
    else if (e.key === '2') setView('tree');
    else if (e.key === '3') setView('wave');
    else if (e.key === 'f' || e.key === 'F') setFilterOpen(!state.filterOpen);
  });

  window.addEventListener('resize', () => {
    syncMobileBottomNav();
  });

  // Initialize state (respect optional #globe / #tree / #wave hash)
  const hashView = window.location.hash.replace('#', '');
  const initialView = ['globe', 'tree', 'wave'].includes(hashView) ? hashView : 'globe';
  updateLabBadge(synthesisLab.counts);
  setLabOpen(state.labOpen);
  setView(initialView);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
