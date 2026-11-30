// Table of Elements Synthesis — Application Controller
import { ELEMENTS, CATEGORIES } from './data/elements.js';
import { formatFormulaFromCounts } from './data/compounds.js';
import { GlobeView } from './views/globeView.js';
import { TreeView } from './views/treeView.js';
import { WaveView } from './views/waveView.js';
import { ElementInspector } from './components/inspector.js';
import { SynthesisLab } from './components/synthesisLab.js';

const state = {
  view: 'globe',            // 'globe' | 'tree' | 'wave'
  category: 'all',          // 'all' | category id
  metalGroup: 'all',        // 'all' | 'metal' | 'metalloid' | 'nonmetal'
  phase: 'all',             // 'all' | 'Solid' | 'Liquid' | 'Gas'
  search: '',
  pickMode: false,
  labOpen: true,
  dark: false
};

// Restore saved theme preference
try {
  const savedTheme = localStorage.getItem('tos-theme');
  if (savedTheme === 'dark') state.dark = true;
} catch { /* ignore */ }

function applyTheme() {
  document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = state.dark ? '☀ Light' : '☾ Dark';
    btn.setAttribute('aria-pressed', String(state.dark));
  }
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

function init() {
  applyTheme();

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

  // Instantiate Inspector & Synthesis Lab
  let globeView, treeView, waveView;

  const inspector = new ElementInspector(document.getElementById('inspector-root'), {
    onAddToSynthesis: (el) => {
      synthesisLab.addElement(el.symbol, 1);
      openLab();
      showToast(`Added +1 ${el.symbol} (${el.name}) to Synthesis Lab`);
    },
    onLoadCompound: (comp) => {
      synthesisLab.loadCounts(comp.counts);
      openLab();
      showToast(`Loaded ${comp.name} (${comp.displayFormula})`);
    },
    onNavigate: (el) => {
      if (state.view === 'globe') globeView.focusElement(el.number);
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
      if (window.innerWidth > 1080) openLab();
      showToast(`+1 ${el.symbol} (${el.name}) → ${formatFormulaFromCounts(synthesisLab.counts)}`);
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

  function refreshAllViews() {
    treeView.refresh();
    waveView.refresh();
    updateMatchCounter();
  }

  function updateMatchCounter() {
    const matched = ELEMENTS.filter(isElementFilteredIn);
    const counter = document.getElementById('filter-match-count');
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    const isFiltered = state.category !== 'all' || state.metalGroup !== 'all' || state.phase !== 'all' || state.search !== '';

    if (counter) {
      counter.textContent = isFiltered ? `Showing ${matched.length} of 118 elements` : 'All 118 elements';
    }
    if (clearFiltersBtn) {
      clearFiltersBtn.hidden = !isFiltered;
    }

    // If user typed a specific search matching 1 element while in globe view, rotate smoothly to it!
    if (state.view === 'globe' && state.search && matched.length === 1) {
      globeView.focusElement(matched[0].number);
    }
  }

  function updateLabBadge(counts) {
    const badge = document.getElementById('lab-toggle-badge');
    const formula = formatFormulaFromCounts(counts);
    if (badge) {
      badge.textContent = formula || '0';
      badge.classList.toggle('has-items', Boolean(formula));
    }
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
    // Trigger globe resize smoothly after layout transition
    setTimeout(() => globeView.resize(), 60);
  }

  function openLab() {
    if (!state.labOpen) setLabOpen(true);
  }

  // On narrow screens, start with Synthesis Lab collapsed so the full table/globe takes center stage
  if (window.innerWidth <= 1080) {
    state.labOpen = false;
  }

  // Wire view tabs
  document.querySelectorAll('.view-tab').forEach(btn => {
    btn.addEventListener('click', () => setView(btn.dataset.view));
  });

  // Wire lab toggle
  document.getElementById('lab-toggle-btn').addEventListener('click', () => {
    setLabOpen(!state.labOpen);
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
      // Clicking active category toggles back to 'all'
      state.category = (state.category === selected && selected !== 'all') ? 'all' : selected;
      // Reset broad metalGroup when choosing a specific family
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

  // Wire Phase Filter
  const phaseSelect = document.getElementById('phase-filter');
  phaseSelect.addEventListener('change', () => {
    state.phase = phaseSelect.value;
    refreshAllViews();
  });

  // Wire Search Input
  const searchInput = document.getElementById('element-search');
  searchInput.addEventListener('input', () => {
    state.search = searchInput.value.trim();
    refreshAllViews();
  });
  searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && state.search) {
      const matched = ELEMENTS.filter(isElementFilteredIn);
      if (matched.length > 0) {
        if (state.view === 'globe') globeView.focusElement(matched[0].number);
        inspector.open(matched[0]);
      }
    }
  });

  // Wire Clear Filters
  document.getElementById('clear-filters-btn').addEventListener('click', () => {
    state.category = 'all';
    state.metalGroup = 'all';
    state.phase = 'all';
    state.search = '';
    searchInput.value = '';
    phaseSelect.value = 'all';
    syncMetalGroupButtons();
    catBar.querySelectorAll('.cat-chip').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
    refreshAllViews();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (e.key === 'Escape' && inspector.isOpen()) {
      inspector.close();
      return;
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
  });

  // Initialize state (respect optional #globe / #tree / #wave hash)
  const hashView = window.location.hash.replace('#', '');
  const initialView = ['globe', 'tree', 'wave'].includes(hashView) ? hashView : 'globe';
  updateLabBadge(synthesisLab.counts);
  setLabOpen(state.labOpen);
  setView(initialView);
}

document.addEventListener('DOMContentLoaded', init);
