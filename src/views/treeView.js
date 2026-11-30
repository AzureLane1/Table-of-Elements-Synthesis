// 118-Element Periodic Tree View
// Exact triangular canopy (rows 1–14 = 105 elements) + 2 trunk rows (3+3 = 6) + 7-element base = 118
import { ELEMENT_BY_NUMBER } from '../data/elements.js';

const TREE_ROW_SIZES = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, // Canopy (1–105)
  3, 3,                                           // Trunk (106–111)
  7                                               // Base (112–118)
];

// Landmark ornament highlights matching the classic periodic tree diagram
const ORNAMENT_RED = new Set([6, 17, 26, 47, 65, 83, 102]);
const ORNAMENT_CYAN = new Set([8, 14, 31, 43, 61, 68, 87, 94]);

export class TreeView {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks; // { onSelect, isFilteredIn, getSynthesisCount }
    this.classicPalette = false;
    this.cells = new Map();
    this.buildDOM();
  }

  buildDOM() {
    this.container.innerHTML = `
      <div class="tree-wrapper">
        <div class="view-subheader">
          <div>
            <h2 class="view-title">Periodic Tree of Elements</h2>
            <p class="view-subtitle">All 118 elements arranged sequentially from Hydrogen (apex) through 14 canopy tiers, trunk (106–111), and base (112–118).</p>
          </div>
          <div class="segmented-mini" role="group" aria-label="Tree color mode">
            <button type="button" class="seg-mini-btn active" data-palette="category">Category Colors</button>
            <button type="button" class="seg-mini-btn" data-palette="classic">Tree Ornament</button>
          </div>
        </div>
        <div class="tree-scroll">
          <div class="tree-pyramid" id="tree-pyramid" role="grid" aria-label="Periodic Tree of Elements"></div>
        </div>
      </div>
    `;

    const pyramid = this.container.querySelector('#tree-pyramid');
    let atomicNum = 1;

    TREE_ROW_SIZES.forEach((count, rowIndex) => {
      const rowEl = document.createElement('div');
      rowEl.className = 'tree-row';
      if (rowIndex === 14 || rowIndex === 15) rowEl.classList.add('tree-trunk');
      if (rowIndex === 16) rowEl.classList.add('tree-base');

      for (let i = 0; i < count; i++) {
        const el = ELEMENT_BY_NUMBER[atomicNum++];
        if (!el) continue;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tree-cell';
        btn.dataset.number = String(el.number);
        btn.dataset.symbol = el.symbol;
        btn.dataset.category = el.category;
        btn.style.setProperty('--el-color', el.color);
        btn.style.setProperty('--el-soft', el.softColor);
        btn.style.setProperty('--el-dark-soft', el.darkSoftColor);

        if (el.number === 1) btn.classList.add('orn-apex');
        else if (ORNAMENT_RED.has(el.number)) btn.classList.add('orn-red');
        else if (ORNAMENT_CYAN.has(el.number)) btn.classList.add('orn-cyan');

        const massShort = el.mass >= 100 ? Number(el.mass).toFixed(1) : Number(el.mass).toFixed(2);
        btn.innerHTML = `
          <span class="tc-num">${el.number}</span>
          <span class="tc-sym">${el.symbol}</span>
          <span class="tc-name">${el.name}</span>
          <span class="tc-mass">${massShort}</span>
          <span class="synth-badge" hidden></span>
        `;
        btn.title = `${el.number} ${el.name} (${el.symbol}) — ${el.categoryLabel} · ${el.mass} u`;

        btn.addEventListener('click', (e) => {
          this.callbacks.onSelect(el, e.shiftKey);
        });

        rowEl.appendChild(btn);
        this.cells.set(el.number, { btn, el, badge: btn.querySelector('.synth-badge') });
      }
      pyramid.appendChild(rowEl);
    });

    this.container.querySelectorAll('.seg-mini-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.classicPalette = btn.dataset.palette === 'classic';
        this.container.querySelectorAll('.seg-mini-btn').forEach(b => b.classList.toggle('active', b === btn));
        pyramid.classList.toggle('classic-tree-palette', this.classicPalette);
      });
    });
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
