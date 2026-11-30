// Detailed Element Inspector Drawer with Bohr Shell Visualizer, 2D Quantum Wave Function,
// Complete Scientific Properties, and Related Compounds Quick-Load
import { ELEMENT_BY_NUMBER, formatTemp } from '../data/elements.js';
import { getCompoundsForElement } from '../data/compounds.js';
import { renderWaveFunctionCanvas } from '../utils/wavefunction.js';

function renderBohrSVG(el) {
  const size = 188;
  const cx = size / 2;
  const cy = size / 2;
  const shells = el.shells || [1];
  const maxR = 82;
  const minR = 24;
  const step = shells.length > 1 ? (maxR - minR) / (shells.length - 1) : 0;

  let ringsHtml = '';
  let electronsHtml = '';

  shells.forEach((count, i) => {
    const r = shells.length === 1 ? 48 : minR + i * step;
    ringsHtml += `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" class="bohr-ring" />`;
    for (let j = 0; j < count; j++) {
      const angle = (j / count) * Math.PI * 2 - Math.PI / 2;
      const ex = cx + Math.cos(angle) * r;
      const ey = cy + Math.sin(angle) * r;
      const isOuter = i === shells.length - 1;
      electronsHtml += `<circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="${isOuter ? 3.5 : 2.6}" class="${isOuter ? 'bohr-e-outer' : 'bohr-e'}" />`;
    }
  });

  return `
    <svg viewBox="0 0 ${size} ${size}" class="bohr-svg" role="img" aria-label="Bohr electron shell model for ${el.name}">
      ${ringsHtml}
      <circle cx="${cx}" cy="${cy}" r="14" fill="${el.color}" />
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" class="bohr-nucleus-txt">${el.symbol}</text>
      ${electronsHtml}
    </svg>
  `;
}

export class ElementInspector {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks; // { onAddToSynthesis, onLoadCompound, onNavigate, onOpenChange }
    this.currentElement = null;
    this.openedAt = 0;
    this.buildShell();
  }

  buildShell() {
    this.container.innerHTML = `
      <div class="drawer-backdrop" id="inspector-backdrop" hidden></div>
      <aside class="inspector-drawer" id="inspector-drawer" aria-label="Element details" aria-hidden="true">
        <div class="inspector-body" id="inspector-content"></div>
      </aside>
    `;

    this.backdrop = this.container.querySelector('#inspector-backdrop');
    this.drawer = this.container.querySelector('#inspector-drawer');
    this.content = this.container.querySelector('#inspector-content');

    this.backdrop.addEventListener('click', () => {
      // Ignore synthetic click events fired immediately after a canvas pointerup tap
      if (performance.now() - this.openedAt < 320) return;
      this.close();
    });
  }

  open(el) {
    this.currentElement = el;
    const related = getCompoundsForElement(el.symbol);
    const { n, l, m } = el.quantum;
    const metalLabel = el.metalGroup === 'metal' ? 'Metal' : (el.metalGroup === 'metalloid' ? 'Metalloid' : 'Nonmetal');
    const densityUnit = el.phase === 'Gas' ? 'g/cm³ (STP)' : 'g/cm³';

    this.content.innerHTML = `
      <div class="insp-header" style="--el-color:${el.color}; --el-soft:${el.softColor}; --el-dark-soft:${el.darkSoftColor}">
        <div class="insp-nav-row">
          <div class="insp-nav-btns">
            <button type="button" class="icon-btn" id="insp-prev" ${el.number <= 1 ? 'disabled' : ''} title="Previous element (Left Arrow)">← Prev</button>
            <button type="button" class="icon-btn" id="insp-next" ${el.number >= 118 ? 'disabled' : ''} title="Next element (Right Arrow)">Next →</button>
          </div>
          <button type="button" class="icon-btn close-btn" id="insp-close" aria-label="Close element details">✕</button>
        </div>

        <div class="insp-hero">
          <div class="insp-tile">
            <span class="it-num">${el.number}</span>
            <span class="it-sym">${el.symbol}</span>
            <span class="it-mass">${el.mass}</span>
          </div>
          <div class="insp-title-col">
            <h2 class="insp-name">${el.name}</h2>
            <div class="insp-badges">
              <span class="badge badge-cat" style="background:${el.color}">${el.categoryLabel}</span>
              <span class="badge badge-neutral">${metalLabel}</span>
              <span class="badge badge-neutral">${el.phase}</span>
              <span class="badge badge-neutral">${el.block}-block</span>
            </div>
            <div class="insp-actions">
              <button type="button" class="btn-primary" id="insp-add-synth">＋ Add ${el.symbol} to Synthesis Lab</button>
            </div>
          </div>
        </div>
      </div>

      <div class="insp-scroll">
        <!-- Dual Visualizers: Bohr Shells & 2D Quantum Wave Function -->
        <section class="insp-section">
          <h3 class="insp-sec-title">Atomic &amp; Quantum Structure</h3>
          <div class="insp-visuals-grid">
            <div class="viz-card">
              <div class="viz-card-head">
                <span>Bohr Electron Shells</span>
                <span class="mono-dim">${el.shells.join(' · ')}</span>
              </div>
              <div class="viz-bohr-wrap">${renderBohrSVG(el)}</div>
            </div>
            <div class="viz-card viz-card-wave">
              <div class="viz-card-head">
                <span>2D Wave Function ψ(${n},${l},${m})</span>
                <span class="mono-dim">${el.orbital} orbital</span>
              </div>
              <div class="viz-wave-wrap">
                <canvas id="insp-wave-canvas" width="188" height="188"></canvas>
              </div>
            </div>
          </div>
          <div class="config-strip">
            <span class="cs-label">Electron Configuration</span>
            <code class="cs-val">${el.config}</code>
          </div>
        </section>

        <!-- Summary & Uses -->
        <section class="insp-section">
          <h3 class="insp-sec-title">Overview &amp; Applications</h3>
          <p class="insp-summary">${el.summary}</p>
          <div class="insp-uses">
            <strong>Key Uses:</strong> ${el.uses}
          </div>
        </section>

        <!-- Complete Properties Table -->
        <section class="insp-section">
          <h3 class="insp-sec-title">Physical &amp; Chemical Properties</h3>
          <dl class="props-grid">
            <div class="prop-item"><dt>Atomic Number (Z)</dt><dd class="mono">${el.number}</dd></div>
            <div class="prop-item"><dt>Atomic Mass</dt><dd class="mono">${el.mass} u</dd></div>
            <div class="prop-item"><dt>Classification</dt><dd>${metalLabel} · ${el.categoryLabel}</dd></div>
            <div class="prop-item"><dt>Period / Group</dt><dd class="mono">Period ${el.period} · Group ${el.group ?? 'f-block'}</dd></div>
            <div class="prop-item"><dt>Phase at STP</dt><dd>${el.phase}</dd></div>
            <div class="prop-item"><dt>Density</dt><dd class="mono">${el.density !== null ? `${el.density} ${densityUnit}` : 'Unknown'}</dd></div>
            <div class="prop-item"><dt>Melting Point</dt><dd class="mono">${formatTemp(el.melt)}</dd></div>
            <div class="prop-item"><dt>Boiling Point</dt><dd class="mono">${formatTemp(el.boil)}</dd></div>
            <div class="prop-item"><dt>Electronegativity</dt><dd class="mono">${el.electronegativity !== null ? `${el.electronegativity} (Pauling)` : 'N/A'}</dd></div>
            <div class="prop-item"><dt>Atomic Radius</dt><dd class="mono">${el.radius !== null ? `${el.radius} pm` : 'Unknown'}</dd></div>
            <div class="prop-item"><dt>1st Ionization</dt><dd class="mono">${el.ionization !== null ? `${el.ionization} eV` : 'Unknown'}</dd></div>
            <div class="prop-item"><dt>Oxidation States</dt><dd class="mono">${el.oxidation}</dd></div>
            <div class="prop-item"><dt>Discovered</dt><dd>${el.year}</dd></div>
            <div class="prop-item"><dt>Discoverer</dt><dd>${el.discoverer}</dd></div>
          </dl>
        </section>

        <!-- Compounds containing this element -->
        <section class="insp-section">
          <h3 class="insp-sec-title">Compounds Containing ${el.name} (${related.length})</h3>
          ${related.length > 0 ? `
            <div class="related-compounds">
              ${related.map((c, idx) => `
                <button type="button" class="rel-comp-chip" data-rel-idx="${idx}" title="Load ${c.name} in Synthesis Lab">
                  <span class="rc-formula">${c.displayFormula}</span>
                  <span class="rc-name">${c.name}</span>
                </button>
              `).join('')}
            </div>
          ` : `
            <p class="muted-note">No built-in compounds yet for ${el.name}. Add ${el.symbol} to the Synthesis Lab and use live PubChem lookup to explore known compounds online.</p>
          `}
        </section>
      </div>
    `;

    // Wire events
    this.content.querySelector('#insp-close').addEventListener('click', () => this.close());
    this.content.querySelector('#insp-add-synth').addEventListener('click', () => {
      this.callbacks.onAddToSynthesis(el);
    });

    const prevBtn = this.content.querySelector('#insp-prev');
    const nextBtn = this.content.querySelector('#insp-next');
    if (prevBtn && el.number > 1) {
      prevBtn.addEventListener('click', () => this.open(ELEMENT_BY_NUMBER[el.number - 1]));
    }
    if (nextBtn && el.number < 118) {
      nextBtn.addEventListener('click', () => this.open(ELEMENT_BY_NUMBER[el.number + 1]));
    }

    this.content.querySelectorAll('.rel-comp-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const comp = related[Number(chip.dataset.relIdx)];
        if (comp) {
          this.close();
          this.callbacks.onLoadCompound(comp);
        }
      });
    });

    const wasOpen = this.isOpen();
    this.openedAt = performance.now();
    this.backdrop.hidden = false;
    this.drawer.classList.add('open');
    this.drawer.setAttribute('aria-hidden', 'false');
    if (!wasOpen && this.callbacks.onOpenChange) this.callbacks.onOpenChange(true);
    if (this.callbacks.onNavigate) this.callbacks.onNavigate(el);

    // Defer high-res 2D wave function rasterization so the drawer slide starts smoothly on frame 1
    const waveCanvas = this.content.querySelector('#insp-wave-canvas');
    if (waveCanvas) {
      requestAnimationFrame(() => {
        if (this.currentElement && this.currentElement.number === el.number) {
          renderWaveFunctionCanvas(waveCanvas, n, l, m, 188);
        }
      });
    }
  }

  isOpen() {
    return this.drawer.classList.contains('open');
  }

  close() {
    if (!this.isOpen() && this.backdrop.hidden) return;
    this.drawer.classList.remove('open');
    this.drawer.setAttribute('aria-hidden', 'true');
    this.backdrop.hidden = true;
    this.currentElement = null;
    if (this.callbacks.onOpenChange) this.callbacks.onOpenChange(false);
  }
}
