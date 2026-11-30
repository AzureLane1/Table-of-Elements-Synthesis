// Periodic Table: Wave Functions of the Outermost Electrons in 2D
// Renders real 2D hydrogen-like Schrödinger wave functions ψ(n,l,m) for all 118 elements
import { ELEMENTS } from '../data/elements.js';
import { renderWaveFunctionCanvas } from '../utils/wavefunction.js';

export class WaveView {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks; // { onSelect, isFilteredIn, getSynthesisCount }
    this.cells = new Map();
    this.renderedWaves = false;
    this.showClassicMode = false;
    this.buildDOM();
  }

  buildDOM() {
    this.container.innerHTML = `
      <div class="wave-wrapper">
        <div class="view-subheader">
          <div>
            <h2 class="view-title">Periodic Table — 2D Electron Wave Functions</h2>
            <p class="view-subtitle">Each cell plots the 2D Schrödinger wave function ψ(n, l, m) of the element’s outermost electron. Gold indicates positive phase (+), cyan-blue indicates negative phase (−).</p>
          </div>
          <div class="segmented-mini" role="group" aria-label="Wave table display mode">
            <button type="button" class="seg-mini-btn active" data-mode="wave">Wave Functions (2D)</button>
            <button type="button" class="seg-mini-btn" data-mode="classic">Classic Table</button>
          </div>
        </div>

        <div class="wave-scroll">
          <div class="wave-board" id="wave-board">
            <div class="wave-grid" id="wave-grid" role="grid" aria-label="Periodic Table of 2D Wave Functions">
              <!-- Editorial Hero Block in the gap above d-block (cols 3-12, rows 1-3) -->
              <div class="wave-hero-box">
                <div class="wave-hero-title">Periodic Table</div>
                <div class="wave-hero-sub">Wave Functions of the Outermost Electrons in 2D</div>
                <p class="wave-hero-desc">
                  Solutions of the Schrödinger equation showing radial nodes and angular lobes for each atom’s outermost orbital <em>(n, l, m)</em>. All orbitals are scaled uniformly for clarity.
                </p>
                <div class="wave-scale-bar">
                  <span class="ws-label">−1</span>
                  <span class="ws-grad" aria-hidden="true"></span>
                  <span class="ws-label">+1</span>
                  <span class="ws-note">Phase ψ(r, θ)</span>
                  <span class="ws-divider">·</span>
                  <span class="ws-note">Top: Z Symbol · Bottom: Orbital &amp; (n,l,m)</span>
                </div>
              </div>

              <!-- Lanthanide / Actinide series markers in main grid -->
              <div class="series-marker" style="grid-column: 3; grid-row: 6;" title="Lanthanides 57–71">57–71 *</div>
              <div class="series-marker" style="grid-column: 3; grid-row: 7;" title="Actinides 89–103">89–103 **</div>
              <div class="series-row-label" style="grid-column: 1 / span 2; grid-row: 9;">Lanthanides *</div>
              <div class="series-row-label" style="grid-column: 1 / span 2; grid-row: 10;">Actinides **</div>
            </div>
          </div>
        </div>
      </div>
    `;

    const grid = this.container.querySelector('#wave-grid');
    const board = this.container.querySelector('#wave-board');

    for (const el of ELEMENTS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wave-cell';
      btn.style.gridColumn = String(el.col);
      btn.style.gridRow = String(el.row);
      btn.style.setProperty('--el-color', el.color);
      btn.style.setProperty('--el-soft', el.softColor);
      btn.style.setProperty('--el-dark-soft', el.darkSoftColor);
      btn.dataset.number = String(el.number);
      btn.dataset.symbol = el.symbol;

      const { n, l, m } = el.quantum;
      const massShort = el.mass >= 100 ? Number(el.mass).toFixed(1) : Number(el.mass).toFixed(2);

      btn.innerHTML = `
        <canvas class="wc-canvas" width="64" height="64" aria-hidden="true"></canvas>
        <div class="wc-top">
          <span class="wc-num">${el.number}</span>
          <span class="wc-sym">${el.symbol}</span>
        </div>
        <div class="wc-classic-body">
          <span class="wc-classic-sym">${el.symbol}</span>
          <span class="wc-classic-name">${el.name}</span>
          <span class="wc-classic-mass">${massShort}</span>
        </div>
        <div class="wc-bottom">
          <span class="wc-orb">${el.orbital}</span>
          <span class="wc-q">${n},${l},${m}</span>
        </div>
        <span class="wc-cat-bar" style="background:${el.color}" aria-hidden="true"></span>
        <span class="synth-badge" hidden></span>
      `;
      btn.title = `${el.number} ${el.name} (${el.symbol}) · ${el.orbital} (n=${n}, l=${l}, m=${m}) · ${el.categoryLabel}`;

      btn.addEventListener('click', (e) => {
        this.callbacks.onSelect(el, e.shiftKey);
      });

      grid.appendChild(btn);
      this.cells.set(el.number, {
        btn,
        el,
        canvas: btn.querySelector('.wc-canvas'),
        badge: btn.querySelector('.synth-badge')
      });
    }

    this.container.querySelectorAll('.seg-mini-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.showClassicMode = btn.dataset.mode === 'classic';
        this.container.querySelectorAll('.seg-mini-btn').forEach(b => b.classList.toggle('active', b === btn));
        board.classList.toggle('classic-table-mode', this.showClassicMode);
      });
    });
  }

  ensureRendered() {
    if (this.renderedWaves) return;
    this.renderedWaves = true;

    for (const { canvas, el } of this.cells.values()) {
      const { n, l, m } = el.quantum;
      renderWaveFunctionCanvas(canvas, n, l, m, 64);
    }
  }

  refresh() {
    for (const { btn, el, badge } of this.cells.values()) {
      const inFilter = this.callbacks.isFilteredIn(el);
      btn.classList.toggle('dimmed', !inFilter);

      const count = this.callbacks.getSynthesisCount(el.symbol);
      if (count > 0) {
        badge.hidden = false;
        badge.textContent = `×${count}`;
        btn.classList.add('in-synthesis');
      } else {
        badge.hidden = true;
        btn.classList.remove('in-synthesis');
      }
    }
  }
}
