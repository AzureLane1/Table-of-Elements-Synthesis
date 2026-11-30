// Interactive Compound Synthesis Lab with Live Formula Matching & Online PubChem API Search
import { ELEMENTS, ELEMENT_BY_SYMBOL } from '../data/elements.js';
import {
  COMPOUNDS,
  formatFormulaFromCounts,
  calculateMolarMass,
  findLocalCompounds,
  analyzeChemistryFeedback,
  searchPubChemByFormula,
  toHillKey
} from '../data/compounds.js';

const QUICK_EXAMPLES = [
  { label: 'H₂O · Water', counts: { H: 2, O: 1 } },
  { label: 'NaCl · Salt', counts: { Na: 1, Cl: 1 } },
  { label: 'CO₂ · Carbon Dioxide', counts: { C: 1, O: 2 } },
  { label: 'NH₃ · Ammonia', counts: { N: 1, H: 3 } },
  { label: 'CH₄ · Methane', counts: { C: 1, H: 4 } },
  { label: 'C₆H₁₂O₆ · Glucose', counts: { C: 6, H: 12, O: 6 } },
  { label: 'H₂SO₄ · Sulfuric Acid', counts: { H: 2, S: 1, O: 4 } },
  { label: 'Fe₂O₃ · Rust', counts: { Fe: 2, O: 3 } }
];

const CATALOG_CATEGORIES = ['All', 'Everyday', 'Acid', 'Base', 'Salt', 'Gas', 'Mineral', 'Organic', 'Biomolecule', 'Semiconductor', 'Alloy', 'Industrial', 'Oxidizer', 'Exotic'];

export class SynthesisLab {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks; // { onChangeCounts, onTogglePickMode, onInspectElement }
    this.counts = { H: 2, O: 1 }; // Start preloaded with Water (H2O) so user sees synthesis immediately!
    this.activeTab = 'builder';   // 'builder' | 'catalog'
    this.catalogFilter = 'All';
    this.catalogQuery = '';
    this.pubchemState = { key: '', loading: false, data: null };
    this.pickMode = false;

    this.buildDOM();
    this.render();
  }

  buildDOM() {
    this.container.innerHTML = `
      <div class="synth-panel">
        <div class="synth-head">
          <div class="synth-head-top">
            <div>
              <h2 class="synth-title">Compound Synthesis Lab</h2>
              <p class="synth-sub">Combine elements to synthesize compounds &amp; query PubChem live.</p>
            </div>
            <button type="button" class="icon-btn synth-close-mobile" id="synth-close-mobile" aria-label="Close Synthesis Lab">✕</button>
          </div>

          <div class="synth-mode-bar">
            <button type="button" class="pick-mode-btn" id="pick-mode-btn" aria-pressed="false">
              <span class="pm-dot"></span>
              <span class="pm-text">Click Table to Add Elements: <strong>OFF</strong></span>
            </button>
            <div class="synth-tabs" role="tablist">
              <button type="button" class="synth-tab active" data-tab="builder" role="tab" aria-selected="true">Synthesizer</button>
              <button type="button" class="synth-tab" data-tab="catalog" role="tab" aria-selected="false">Catalog (${COMPOUNDS.length})</button>
            </div>
          </div>
        </div>

        <div class="synth-body" id="synth-body"></div>
      </div>
    `;

    this.body = this.container.querySelector('#synth-body');
    this.pickBtn = this.container.querySelector('#pick-mode-btn');

    this.pickBtn.addEventListener('click', () => {
      this.setPickMode(!this.pickMode);
    });

    this.container.querySelectorAll('.synth-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        this.activeTab = btn.dataset.tab;
        this.container.querySelectorAll('.synth-tab').forEach(b => {
          const on = b === btn;
          b.classList.toggle('active', on);
          b.setAttribute('aria-selected', String(on));
        });
        this.render();
      });
    });

    this.container.querySelector('#synth-close-mobile').addEventListener('click', () => {
      if (this.callbacks.onCloseMobile) this.callbacks.onCloseMobile();
    });
  }

  setPickMode(enabled) {
    this.pickMode = enabled;
    this.pickBtn.classList.toggle('active', enabled);
    this.pickBtn.setAttribute('aria-pressed', String(enabled));
    this.pickBtn.querySelector('.pm-text').innerHTML =
      `Click Table to Add Elements: <strong>${enabled ? 'ON' : 'OFF'}</strong>`;
    if (this.callbacks.onTogglePickMode) this.callbacks.onTogglePickMode(enabled);
  }

  addElement(symbol, qty = 1) {
    this.counts[symbol] = (this.counts[symbol] || 0) + qty;
    if (this.counts[symbol] <= 0) delete this.counts[symbol];
    this.activeTab = 'builder';
    this.syncTabs();
    this.pubchemState = { key: '', loading: false, data: null };
    this.render();
    this.callbacks.onChangeCounts(this.counts);
  }

  setElementCount(symbol, qty) {
    const n = Math.max(0, Math.min(99, Math.floor(Number(qty) || 0)));
    if (n <= 0) delete this.counts[symbol];
    else this.counts[symbol] = n;
    this.pubchemState = { key: '', loading: false, data: null };
    this.render();
    this.callbacks.onChangeCounts(this.counts);
  }

  loadCounts(newCounts) {
    this.counts = { ...newCounts };
    this.activeTab = 'builder';
    this.syncTabs();
    this.pubchemState = { key: '', loading: false, data: null };
    this.render();
    this.callbacks.onChangeCounts(this.counts);
  }

  clear() {
    this.counts = {};
    this.pubchemState = { key: '', loading: false, data: null };
    this.render();
    this.callbacks.onChangeCounts(this.counts);
  }

  getCount(symbol) {
    return this.counts[symbol] || 0;
  }

  getTotalAtoms() {
    return Object.values(this.counts).reduce((a, b) => a + b, 0);
  }

  syncTabs() {
    this.container.querySelectorAll('.synth-tab').forEach(b => {
      const on = b.dataset.tab === this.activeTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }

  async triggerPubChemSearch() {
    const key = toHillKey(this.counts);
    if (!key) return;
    this.pubchemState = { key, loading: true, data: null };
    this.render();
    const res = await searchPubChemByFormula(this.counts);
    // Only apply if user hasn't changed elements mid-request
    if (toHillKey(this.counts) === key) {
      this.pubchemState = { key, loading: false, data: res };
      this.render();
    }
  }

  render() {
    if (this.activeTab === 'catalog') {
      this.renderCatalog();
    } else {
      this.renderBuilder();
    }
  }

  renderBuilder() {
    const entries = Object.entries(this.counts).filter(([, n]) => n > 0);
    const formula = formatFormulaFromCounts(this.counts);
    const hillKey = toHillKey(this.counts);
    const molarMass = calculateMolarMass(this.counts);
    const lookup = findLocalCompounds(this.counts);

    this.body.innerHTML = `
      <!-- Quick Add Element Input -->
      <div class="synth-adder">
        <div class="adder-input-wrap">
          <input type="text" id="synth-el-input" class="adder-input" placeholder="Add element (e.g. H, Oxygen, Fe, Cl)..." autocomplete="off" />
          <div class="adder-suggestions" id="adder-suggestions" hidden></div>
        </div>
        ${entries.length > 0 ? `<button type="button" class="btn-ghost-sm" id="synth-clear-btn">Clear</button>` : ''}
      </div>

      <!-- Active Elements Vessel -->
      <div class="vessel-box">
        <div class="vessel-header">
          <span class="vessel-label">Reaction Vessel</span>
          ${formula ? `<span class="vessel-formula">${formula}</span>` : '<span class="vessel-empty-lbl">Empty</span>'}
        </div>

        ${entries.length === 0 ? `
          <div class="vessel-placeholder">
            Pick elements from the table (or type above) to synthesize a compound.
          </div>
        ` : `
          <div class="vessel-chips">
            ${entries.map(([sym, qty]) => {
              const el = ELEMENT_BY_SYMBOL[sym];
              return `
                <div class="el-chip" style="--el-color:${el ? el.color : '#666'}">
                  <button type="button" class="ec-ident" data-inspect="${sym}" title="Inspect ${el ? el.name : sym}">
                    <span class="ec-sym">${sym}</span>
                    <span class="ec-name">${el ? el.name : sym}</span>
                  </button>
                  <div class="ec-qty-ctrl">
                    <button type="button" class="ec-step" data-dec="${sym}" aria-label="Decrease ${sym}">−</button>
                    <input type="number" class="ec-num-input" data-set="${sym}" value="${qty}" min="1" max="99" aria-label="Quantity of ${sym}" />
                    <button type="button" class="ec-step" data-inc="${sym}" aria-label="Increase ${sym}">+</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="vessel-metrics">
            <span>Molar Mass: <strong class="mono">${molarMass.toFixed(3)} g/mol</strong></span>
            <span>Total Atoms: <strong class="mono">${this.getTotalAtoms()}</strong></span>
          </div>
        `}
      </div>

      <!-- Quick Example Presets -->
      <div class="presets-strip">
        <span class="presets-label">Try:</span>
        <div class="presets-list">
          ${QUICK_EXAMPLES.map((ex, i) => `
            <button type="button" class="preset-chip" data-preset="${i}">${ex.label}</button>
          `).join('')}
        </div>
      </div>

      <!-- Synthesis Result Section -->
      <div class="synth-results" id="synth-results">
        ${entries.length > 0 ? this.renderResultsHTML(lookup, formula, hillKey, molarMass) : ''}
      </div>
    `;

    this.bindBuilderEvents(lookup);
  }

  renderResultsHTML(lookup, formula, hillKey, molarMass) {
    let html = '';

    // 1. Exact local matches
    if (lookup.exact.length > 0) {
      html += lookup.exact.map(c => `
        <article class="compound-card compound-match">
          <div class="cc-top">
            <div>
              <div class="cc-kicker">Synthesized Compound</div>
              <h3 class="cc-name">${c.name}</h3>
              <div class="cc-iupac">IUPAC: ${c.iupac}</div>
            </div>
            <div class="cc-formula-badge">${c.displayFormula}</div>
          </div>

          <div class="cc-tags">
            <span class="badge badge-accent">${c.category}</span>
            <span class="badge badge-neutral">${c.bondType}</span>
            <span class="badge badge-neutral">${c.state}</span>
          </div>

          <div class="cc-equation">
            <span class="cc-eq-label">Formation</span>
            <code>${c.equation}</code>
          </div>

          <p class="cc-desc">${c.description}</p>

          <dl class="cc-stats">
            <div><dt>Molar Mass</dt><dd class="mono">${c.molarMass.toFixed(3)} g/mol</dd></div>
            <div><dt>Melting Pt</dt><dd class="mono">${c.meltC !== null ? `${c.meltC} °C` : 'Decomposes / N/A'}</dd></div>
            <div><dt>Boiling Pt</dt><dd class="mono">${c.boilC !== null ? `${c.boilC} °C` : 'Decomposes / N/A'}</dd></div>
          </dl>

          <div class="cc-detail-row"><strong>Real-World Uses:</strong> ${c.uses}</div>
          <div class="cc-detail-row cc-hazard"><strong>Safety:</strong> ${c.hazard}</div>

          <div class="cc-links">
            <button type="button" class="btn-outline-sm" id="pubchem-search-btn">Search PubChem (Isomers &amp; Web Data)</button>
            <a class="ext-link" href="https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(hillKey)}" target="_blank" rel="noopener noreferrer">PubChem ↗</a>
            <a class="ext-link" href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(c.name)}" target="_blank" rel="noopener noreferrer">Wikipedia ↗</a>
          </div>
        </article>
      `).join('');
    } else if (lookup.multiple) {
      // Stoichiometric multiple match (e.g. 4 H + 2 O = 2 × H2O)
      const c = lookup.multiple.compounds[0];
      const f = lookup.multiple.factor;
      html += `
        <article class="compound-card compound-multiple">
          <div class="cc-top">
            <div>
              <div class="cc-kicker">Stoichiometric Multiple Detected</div>
              <h3 class="cc-name">${f} × ${c.name}</h3>
              <div class="cc-iupac">${formula} reduces to ${f} molecules of ${c.displayFormula}</div>
            </div>
            <div class="cc-formula-badge">${f} ${c.displayFormula}</div>
          </div>
          <p class="cc-desc">${c.description}</p>
          <div class="cc-links">
            <button type="button" class="btn-primary-sm" id="simplify-ratio-btn">Simplify to 1 × ${c.displayFormula}</button>
            <button type="button" class="btn-outline-sm" id="pubchem-search-btn">Search PubChem for ${formula}</button>
          </div>
        </article>
      `;
    } else {
      // No local match — show smart chemistry analysis + live PubChem search CTA
      const feedback = analyzeChemistryFeedback(this.counts);
      html += `
        <article class="compound-card compound-explore">
          <div class="cc-kicker">Online Formula Discovery</div>
          <h3 class="cc-name">Formula ${formula}</h3>
          <p class="cc-desc">${feedback}</p>
          <div class="cc-links">
            <button type="button" class="btn-primary-sm" id="pubchem-search-btn">
              Search Internet (NIH PubChem) for ${formula}
            </button>
            <a class="ext-link" href="https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(hillKey)}" target="_blank" rel="noopener noreferrer">Open PubChem ↗</a>
          </div>
        </article>
      `;
    }

    // 2. Live PubChem Results Block
    if (this.pubchemState.key === hillKey) {
      if (this.pubchemState.loading) {
        html += `
          <div class="pubchem-box pubchem-loading">
            <span class="spinner" aria-hidden="true"></span>
            Querying NIH PubChem database for <strong>${formula}</strong>...
          </div>
        `;
      } else if (this.pubchemState.data) {
        const pd = this.pubchemState.data;
        if (pd.status === 'ok' && pd.results.length > 0) {
          html += `
            <div class="pubchem-box">
              <div class="pb-head">
                <strong>Live PubChem Results for ${formula}</strong>
                <span class="pb-count">${pd.results.length} found online</span>
              </div>
              <div class="pb-list">
                ${pd.results.map(item => `
                  <div class="pb-item">
                    <div class="pb-item-top">
                      <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="pb-title">${item.title} ↗</a>
                      <span class="mono pb-mw">${item.molecularWeight ? `${item.molecularWeight} g/mol` : ''}</span>
                    </div>
                    ${item.iupac && item.iupac !== item.title ? `<div class="pb-iupac">IUPAC: ${item.iupac}</div>` : ''}
                    ${item.description ? `<p class="pb-desc">${item.description.slice(0, 260)}${item.description.length > 260 ? '…' : ''}</p>` : ''}
                    ${item.smiles ? `<div class="pb-smiles">SMILES: <code>${item.smiles}</code></div>` : ''}
                  </div>
                `).join('')}
              </div>
            </div>
          `;
        } else if (pd.status === 'not_found') {
          html += `
            <div class="pubchem-box pubchem-empty">
              No verified chemical compound with exact formula <strong>${formula}</strong> was found in PubChem. Try adjusting element ratios to satisfy valence rules!
            </div>
          `;
        } else if (pd.status === 'error') {
          html += `
            <div class="pubchem-box pubchem-error">
              Live PubChem lookup unavailable (${pd.error}). You can still open
              <a href="https://pubchem.ncbi.nlm.nih.gov/#query=${encodeURIComponent(hillKey)}" target="_blank" rel="noopener noreferrer">PubChem directly ↗</a>.
            </div>
          `;
        }
      }
    }

    // 3. Suggested related compounds using these elements
    if (lookup.partialMatches.length > 0) {
      html += `
        <div class="suggestions-box">
          <div class="sug-title">
            ${lookup.sameElementSet.length > 0 ? 'Other Compounds With These Exact Elements' : 'Compounds You Can Make With These Elements'}
          </div>
          <div class="related-compounds">
            ${lookup.partialMatches.map((c, idx) => `
              <button type="button" class="rel-comp-chip" data-sug-idx="${idx}">
                <span class="rc-formula">${c.displayFormula}</span>
                <span class="rc-name">${c.name}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;
    }

    return html;
  }

  bindBuilderEvents(lookup) {
    const clearBtn = this.body.querySelector('#synth-clear-btn');
    if (clearBtn) clearBtn.addEventListener('click', () => this.clear());

    // Element quick-add autocomplete
    const input = this.body.querySelector('#synth-el-input');
    const sugBox = this.body.querySelector('#adder-suggestions');

    const updateSuggestions = () => {
      const q = input.value.trim().toLowerCase();
      if (!q) {
        sugBox.hidden = true;
        return;
      }
      const matches = ELEMENTS.filter(e =>
        e.symbol.toLowerCase() === q ||
        e.symbol.toLowerCase().startsWith(q) ||
        e.name.toLowerCase().includes(q) ||
        String(e.number) === q
      ).sort((a, b) => {
        const aExact = a.symbol.toLowerCase() === q || a.name.toLowerCase() === q ? 0 : 1;
        const bExact = b.symbol.toLowerCase() === q || b.name.toLowerCase() === q ? 0 : 1;
        return aExact - bExact || a.number - b.number;
      }).slice(0, 7);

      if (matches.length === 0) {
        sugBox.hidden = true;
        return;
      }

      sugBox.hidden = false;
      sugBox.innerHTML = matches.map(e => `
        <button type="button" class="adder-sug-item" data-add-sym="${e.symbol}">
          <span class="as-dot" style="background:${e.color}"></span>
          <strong class="mono">${e.symbol}</strong>
          <span>${e.name}</span>
          <span class="as-num">#${e.number}</span>
        </button>
      `).join('');

      sugBox.querySelectorAll('.adder-sug-item').forEach(btn => {
        btn.addEventListener('click', () => {
          this.addElement(btn.dataset.addSym, 1);
        });
      });
    };

    input.addEventListener('input', updateSuggestions);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = sugBox.querySelector('.adder-sug-item');
        if (first) {
          e.preventDefault();
          this.addElement(first.dataset.addSym, 1);
        }
      } else if (e.key === 'Escape') {
        sugBox.hidden = true;
      }
    });

    // Quantity controls
    this.body.querySelectorAll('[data-inc]').forEach(btn => {
      btn.addEventListener('click', () => this.addElement(btn.dataset.inc, 1));
    });
    this.body.querySelectorAll('[data-dec]').forEach(btn => {
      btn.addEventListener('click', () => this.addElement(btn.dataset.dec, -1));
    });
    this.body.querySelectorAll('[data-set]').forEach(inp => {
      inp.addEventListener('change', () => this.setElementCount(inp.dataset.set, inp.value));
    });
    this.body.querySelectorAll('[data-inspect]').forEach(btn => {
      btn.addEventListener('click', () => {
        const el = ELEMENT_BY_SYMBOL[btn.dataset.inspect];
        if (el && this.callbacks.onInspectElement) this.callbacks.onInspectElement(el);
      });
    });

    // Presets
    this.body.querySelectorAll('[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        const ex = QUICK_EXAMPLES[Number(btn.dataset.preset)];
        if (ex) this.loadCounts(ex.counts);
      });
    });

    // Simplify stoichiometric multiple
    const simpBtn = this.body.querySelector('#simplify-ratio-btn');
    if (simpBtn && lookup.multiple) {
      simpBtn.addEventListener('click', () => {
        this.loadCounts(lookup.multiple.compounds[0].counts);
      });
    }

    // Live PubChem button
    const pubBtn = this.body.querySelector('#pubchem-search-btn');
    if (pubBtn) {
      pubBtn.addEventListener('click', () => this.triggerPubChemSearch());
    }

    // Suggested compound chips
    this.body.querySelectorAll('[data-sug-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        const comp = lookup.partialMatches[Number(btn.dataset.sugIdx)];
        if (comp) this.loadCounts(comp.counts);
      });
    });
  }

  renderCatalog() {
    const q = this.catalogQuery.trim().toLowerCase();
    const filtered = COMPOUNDS.filter(c => {
      if (this.catalogFilter !== 'All' && c.category !== this.catalogFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.iupac.toLowerCase().includes(q) ||
        c.key.toLowerCase().includes(q) ||
        c.displayFormula.toLowerCase().includes(q) ||
        c.uses.toLowerCase().includes(q)
      );
    });

    this.body.innerHTML = `
      <div class="catalog-controls">
        <input type="search" id="catalog-search" class="adder-input" placeholder="Search compounds (e.g. Water, Sugar, NaCl, Acid)..." value="${this.catalogQuery.replace(/"/g, '&quot;')}" />
        <div class="catalog-cats">
          ${CATALOG_CATEGORIES.map(cat => `
            <button type="button" class="cat-pill ${this.catalogFilter === cat ? 'active' : ''}" data-ccat="${cat}">${cat}</button>
          `).join('')}
        </div>
      </div>

      <div class="catalog-count">${filtered.length} compound${filtered.length === 1 ? '' : 's'}</div>

      <div class="catalog-list">
        ${filtered.map(c => `
          <button type="button" class="catalog-row" data-ckey="${c.key}">
            <div class="cr-formula">${c.displayFormula}</div>
            <div class="cr-info">
              <div class="cr-name">${c.name}</div>
              <div class="cr-meta">${c.category} · ${c.bondType} · ${c.molarMass.toFixed(2)} g/mol</div>
            </div>
            <span class="cr-load">Load →</span>
          </button>
        `).join('')}
      </div>
    `;

    const searchInp = this.body.querySelector('#catalog-search');
    searchInp.addEventListener('input', () => {
      this.catalogQuery = searchInp.value;
      this.renderCatalog();
      // Preserve focus & cursor
      const fresh = this.body.querySelector('#catalog-search');
      if (fresh) {
        fresh.focus();
        fresh.setSelectionRange(fresh.value.length, fresh.value.length);
      }
    });

    this.body.querySelectorAll('[data-ccat]').forEach(btn => {
      btn.addEventListener('click', () => {
        this.catalogFilter = btn.dataset.ccat;
        this.renderCatalog();
      });
    });

    this.body.querySelectorAll('[data-ckey]').forEach(btn => {
      btn.addEventListener('click', () => {
        const comp = COMPOUNDS.find(c => c.key === btn.dataset.ckey);
        if (comp) this.loadCounts(comp.counts);
      });
    });
  }
}
