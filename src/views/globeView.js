// Interactive 3D Rotatable Periodic Table Globe (Canvas 3D Spherical Projection)
// Supports mouse drag, touch drag, two-finger pinch-to-zoom, and momentum inertia.
import { ELEMENT_BY_NUMBER } from '../data/elements.js';

const DEG = Math.PI / 180;

// Non-overlapping 118-element periodic band mapping wrapping cleanly around the sphere.
// Every band's tile width is strictly clamped to its spherical chord spacing so tiles
// never collide — including H & He near the north pole and Actinides near the south pole.
function buildGlobeNodes() {
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  const bands = [
    { lat: 73, dLat: 15.0, nums: [1, 2], lonSpan: 170, lonOffset: -85 },
    { lat: 57, dLat: 14.5, nums: range(3, 10), lonSpan: 360, lonOffset: 0 },
    { lat: 41.5, dLat: 14.5, nums: range(11, 18), lonSpan: 360, lonOffset: 0 },
    { lat: 25.5, dLat: 14.8, nums: range(19, 36), lonSpan: 360, lonOffset: 0 },
    { lat: 9.5, dLat: 14.8, nums: range(37, 54), lonSpan: 360, lonOffset: 0 },
    { lat: -6.5, dLat: 14.8, nums: [55, 56, 57, ...range(72, 86)], lonSpan: 360, lonOffset: 0 },
    { lat: -22.5, dLat: 14.8, nums: [87, 88, 89, ...range(104, 118)], lonSpan: 360, lonOffset: 0 },
    { lat: -39.5, dLat: 15.0, nums: range(58, 71), lonSpan: 360, lonOffset: 12 },
    { lat: -56.5, dLat: 15.0, nums: range(90, 103), lonSpan: 360, lonOffset: 12 }
  ];

  const nodes = [];
  for (const band of bands) {
    const phi = band.lat * DEG;
    const cosPhi = Math.cos(phi);
    const sinPhi = Math.sin(phi);
    const count = band.nums.length;
    const stepDeg = band.lonSpan / count;

    // Exact 3D Euclidean chord distance between adjacent centers on this latitude circle
    const chord = 2 * cosPhi * Math.sin((stepDeg * 0.5) * DEG);
    const safeW = Math.min(0.30, chord * 0.80);
    const safeH = Math.min(0.215, (band.dLat * DEG) * 0.78);

    band.nums.forEach((num, idx) => {
      const el = ELEMENT_BY_NUMBER[num];
      if (!el) return;
      const lonDeg = band.lonOffset + (idx + 0.5) * stepDeg - 180;
      const lam = lonDeg * DEG;
      const cosL = Math.cos(lam);
      const sinL = Math.sin(lam);

      // Unit normal on sphere (y points up, z points toward camera)
      const nx = cosPhi * sinL;
      const ny = sinPhi;
      const nz = cosPhi * cosL;

      // Tangent right (increasing longitude)
      const ux = cosL;
      const uy = 0;
      const uz = -sinL;

      // Tangent down (decreasing latitude)
      const vx = sinPhi * sinL;
      const vy = -cosPhi;
      const vz = sinPhi * cosL;

      nodes.push({
        el,
        phi,
        lam,
        n: [nx, ny, nz],
        u: [ux, uy, uz],
        v: [vx, vy, vz],
        w: safeW,
        h: safeH
      });
    });
  }
  return nodes;
}

// Rotate 3D vector by yaw (around Y) then pitch (around X)
function rotateVec(vec, cosY, sinY, cosX, sinX) {
  const [x, y, z] = vec;
  const x1 = x * cosY + z * sinY;
  const z1 = -x * sinY + z * cosY;
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;
  return [x1, y2, z2];
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export class GlobeView {
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks; // { onSelect, isFilteredIn, getSynthesisCount, isDark }
    this.nodes = buildGlobeNodes();

    // Start angled gracefully across classic front-face elements
    this.yaw = -0.35;
    this.pitch = 0.16;
    this.velYaw = 0;
    this.velPitch = 0;
    this.targetYaw = null;
    this.targetPitch = null;
    this.zoom = 1.0;
    this.targetZoom = null;
    this.autoRotate = true;
    this.isDragging = false;
    this.dragMoved = false;
    this.lastPointer = null;
    this.activePointers = new Map();
    this.pinchStartDist = 0;
    this.pinchStartZoom = 1.0;
    this.hoveredNode = null;
    this.visible = false;
    this.rafId = null;

    this.projected = [];
    this.buildDOM();
    this.bindEvents();
  }

  buildDOM() {
    this.container.innerHTML = `
      <div class="globe-stage">
        <canvas id="globe-canvas" class="globe-canvas" aria-label="Interactive 3D Periodic Table Globe"></canvas>
        <div class="globe-controls" role="toolbar" aria-label="Globe controls">
          <button type="button" class="globe-ctrl-btn active" id="globe-spin-btn" title="Toggle auto-rotation">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
            <span class="gc-label">Spin</span>
          </button>
          <span class="gc-divider" aria-hidden="true"></span>
          <button type="button" class="globe-ctrl-btn gc-icon-only" id="globe-zoom-in" title="Zoom in" aria-label="Zoom in">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <button type="button" class="globe-ctrl-btn gc-icon-only" id="globe-zoom-out" title="Zoom out" aria-label="Zoom out">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg>
          </button>
          <span class="gc-divider" aria-hidden="true"></span>
          <button type="button" class="globe-ctrl-btn" id="globe-reset-btn" title="Reset globe view">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2"/></svg>
            <span class="gc-label">Reset</span>
          </button>
        </div>
        <div class="globe-hint" id="globe-hint">Drag to rotate · Pinch or scroll to zoom · Tap any element</div>
        <div class="globe-tooltip" id="globe-tooltip" hidden></div>
      </div>
    `;

    this.stage = this.container.querySelector('.globe-stage');
    this.canvas = this.container.querySelector('#globe-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.tooltip = this.container.querySelector('#globe-tooltip');
    this.spinBtn = this.container.querySelector('#globe-spin-btn');
    this.zoomInBtn = this.container.querySelector('#globe-zoom-in');
    this.zoomOutBtn = this.container.querySelector('#globe-zoom-out');
    this.resetBtn = this.container.querySelector('#globe-reset-btn');
  }

  bindEvents() {
    this.spinBtn.addEventListener('click', () => {
      this.autoRotate = !this.autoRotate;
      this.spinBtn.classList.toggle('active', this.autoRotate);
    });

    this.zoomInBtn.addEventListener('click', () => {
      this.targetZoom = Math.min(1.65, (this.targetZoom ?? this.zoom) + 0.16);
    });

    this.zoomOutBtn.addEventListener('click', () => {
      this.targetZoom = Math.max(0.74, (this.targetZoom ?? this.zoom) - 0.16);
    });

    this.resetBtn.addEventListener('click', () => {
      this.targetYaw = -0.35;
      this.targetPitch = 0.16;
      this.targetZoom = 1.0;
      this.velYaw = 0;
      this.velPitch = 0;
    });

    const getCanvasPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const getPinchDistance = () => {
      const pts = Array.from(this.activePointers.values());
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      const pos = getCanvasPos(e);
      this.activePointers.set(e.pointerId, pos);
      this.canvas.setPointerCapture(e.pointerId);

      if (this.activePointers.size === 2) {
        // Begin two-finger pinch zoom
        this.pinchStartDist = getPinchDistance();
        this.pinchStartZoom = this.zoom;
        this.dragMoved = true;
        this.isDragging = false;
        this.targetZoom = null;
        this.hideTooltip();
        return;
      }

      this.isDragging = true;
      this.dragMoved = false;
      this.targetYaw = null;
      this.targetPitch = null;
      this.velYaw = 0;
      this.velPitch = 0;
      this.lastPointer = pos;
      this.canvas.style.cursor = 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const pos = getCanvasPos(e);
      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, pos);
      }

      if (this.activePointers.size === 2 && this.pinchStartDist > 0) {
        const dist = getPinchDistance();
        const ratio = dist / this.pinchStartDist;
        this.zoom = Math.max(0.74, Math.min(1.7, this.pinchStartZoom * ratio));
        this.dragMoved = true;
        return;
      }

      if (this.isDragging && this.lastPointer) {
        const dx = pos.x - this.lastPointer.x;
        const dy = pos.y - this.lastPointer.y;
        if (Math.hypot(dx, dy) > 3) this.dragMoved = true;

        const sensitivity = 0.0052 / Math.sqrt(this.zoom);
        this.yaw += dx * sensitivity;
        this.pitch = Math.max(-1.32, Math.min(1.32, this.pitch + dy * sensitivity));
        this.velYaw = dx * sensitivity * 0.65;
        this.velPitch = dy * sensitivity * 0.65;
        this.lastPointer = pos;
        this.hoveredNode = null;
        this.hideTooltip();
      } else if (e.pointerType !== 'touch') {
        const hit = this.hitTest(pos.x, pos.y);
        this.hoveredNode = hit;
        this.canvas.style.cursor = hit ? 'pointer' : 'grab';
        if (hit) {
          this.showTooltip(hit.el, pos.x, pos.y);
        } else {
          this.hideTooltip();
        }
      }
    });

    const endPointer = (e) => {
      const pos = getCanvasPos(e);
      this.activePointers.delete(e.pointerId);

      if (this.activePointers.size < 2) {
        this.pinchStartDist = 0;
      }

      if (!this.isDragging) return;
      this.isDragging = false;
      this.canvas.style.cursor = 'grab';
      if (!this.dragMoved) {
        const hit = this.hitTest(pos.x, pos.y);
        if (hit) {
          this.callbacks.onSelect(hit.el, e.shiftKey);
        }
      }
    };

    this.canvas.addEventListener('pointerup', endPointer);
    this.canvas.addEventListener('pointercancel', (e) => {
      this.activePointers.delete(e.pointerId);
      this.isDragging = false;
      this.pinchStartDist = 0;
    });
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.isDragging) {
        this.hoveredNode = null;
        this.hideTooltip();
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.07 : 0.07;
      this.targetZoom = null;
      this.zoom = Math.max(0.74, Math.min(1.7, this.zoom + delta));
    }, { passive: false });

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.stage);
  }

  showTooltip(el, x, y) {
    this.tooltip.hidden = false;
    this.tooltip.innerHTML = `
      <div class="gt-top">
        <span class="gt-dot" style="background:${el.color}"></span>
        <strong>${el.number} · ${el.name} (${el.symbol})</strong>
      </div>
      <div class="gt-meta">${el.categoryLabel} · ${el.mass} u · ${el.phase}</div>
    `;
    const rect = this.stage.getBoundingClientRect();
    const left = Math.min(rect.width - 230, Math.max(12, x + 16));
    const top = Math.max(12, y - 56);
    this.tooltip.style.transform = `translate(${left}px, ${top}px)`;
  }

  hideTooltip() {
    this.tooltip.hidden = true;
  }

  resize() {
    const rect = this.stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pw = Math.round(rect.width * dpr);
    const ph = Math.round(rect.height * dpr);
    this.width = rect.width;
    this.height = rect.height;
    if (this.canvas.width !== pw || this.canvas.height !== ph) {
      this.canvas.width = pw;
      this.canvas.height = ph;
    }
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.visible) this.draw();
  }

  focusElement(number) {
    const node = this.nodes.find(n => n.el.number === number);
    if (!node) return;
    this.targetYaw = -node.lam;
    this.targetPitch = node.phi;
    this.velYaw = 0;
    this.velPitch = 0;
  }

  show() {
    this.visible = true;
    this.resize();
    if (!this.rafId) this.loop();
  }

  hide() {
    this.visible = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  hitTest(mx, my) {
    for (let i = this.projected.length - 1; i >= 0; i--) {
      const p = this.projected[i];
      if (p.z < 0.08) continue;
      const dx = mx - p.sx;
      const dy = my - p.sy;
      const det = p.a * p.d - p.b * p.c;
      if (Math.abs(det) < 1e-4) continue;
      const lx = (dx * p.d - dy * p.c) / det;
      const ly = (-dx * p.b + dy * p.a) / det;
      if (Math.abs(lx) <= p.cardW * 0.5 && Math.abs(ly) <= p.cardH * 0.5) {
        return p.node;
      }
    }
    return null;
  }

  loop = () => {
    if (!this.visible) return;

    if (this.targetZoom !== null) {
      this.zoom += (this.targetZoom - this.zoom) * 0.16;
      if (Math.abs(this.targetZoom - this.zoom) < 0.003) {
        this.zoom = this.targetZoom;
        this.targetZoom = null;
      }
    }

    if (!this.isDragging && this.activePointers.size < 2) {
      if (this.targetYaw !== null && this.targetPitch !== null) {
        let dy = this.targetYaw - this.yaw;
        while (dy > Math.PI) dy -= Math.PI * 2;
        while (dy < -Math.PI) dy += Math.PI * 2;
        this.yaw += dy * 0.11;
        this.pitch += (this.targetPitch - this.pitch) * 0.11;
        if (Math.abs(dy) < 0.004 && Math.abs(this.targetPitch - this.pitch) < 0.004) {
          this.targetYaw = null;
          this.targetPitch = null;
        }
      } else {
        this.yaw += this.velYaw;
        this.pitch = Math.max(-1.32, Math.min(1.32, this.pitch + this.velPitch));
        this.velYaw *= 0.93;
        this.velPitch *= 0.93;

        if (this.autoRotate && !this.hoveredNode && Math.abs(this.velYaw) < 0.002) {
          this.yaw += 0.0018;
        }
      }
    }

    this.draw();
    this.rafId = requestAnimationFrame(this.loop);
  };

  draw() {
    const ctx = this.ctx;
    const W = this.width;
    const H = this.height;
    if (!W || !H) return;

    const dark = this.callbacks.isDark();
    ctx.clearRect(0, 0, W, H);

    const cx = W * 0.5;
    const cy = H * 0.445;
    const maxFit = Math.min(W * 0.42, H * 0.37);
    const R = Math.max(118, maxFit * this.zoom);

    // 1. Soft studio grounding shadow underneath the globe
    const shadowY = cy + R * 1.04;
    ctx.save();
    ctx.translate(cx, shadowY);
    ctx.scale(1, 0.16);
    const shadowGrad = ctx.createRadialGradient(0, 0, R * 0.05, 0, 0, R * 0.86);
    shadowGrad.addColorStop(0, dark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(20, 30, 42, 0.18)');
    shadowGrad.addColorStop(0.55, dark ? 'rgba(0, 0, 0, 0.18)' : 'rgba(20, 30, 42, 0.06)');
    shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.beginPath();
    ctx.arc(0, 0, R * 0.86, 0, Math.PI * 2);
    ctx.fillStyle = shadowGrad;
    ctx.fill();
    ctx.restore();

    // 2. Smooth ceramic / obsidian sphere body
    const sphereGrad = ctx.createRadialGradient(
      cx - R * 0.30, cy - R * 0.30, R * 0.06,
      cx, cy, R * 1.02
    );
    if (dark) {
      sphereGrad.addColorStop(0, '#1E2936');
      sphereGrad.addColorStop(0.62, '#131B25');
      sphereGrad.addColorStop(1, '#0B1017');
    } else {
      sphereGrad.addColorStop(0, '#FFFFFF');
      sphereGrad.addColorStop(0.68, '#F4F1EA');
      sphereGrad.addColorStop(1, '#E0DBD0');
    }

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fillStyle = sphereGrad;
    ctx.fill();
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.09)' : 'rgba(23,27,33,0.09)';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Clip tiles cleanly inside the spherical limb
    ctx.clip();

    // Subtle latitude guide arcs for tactile depth
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.035)' : 'rgba(23,27,33,0.04)';
    ctx.lineWidth = 1;
    for (const rFrac of [0.35, 0.68, 0.92]) {
      ctx.beginPath();
      ctx.arc(cx, cy, R * rFrac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Project all 118 element tiles
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const cosX = Math.cos(this.pitch);
    const sinX = Math.sin(this.pitch);

    const cardW = 100;
    const cardH = 108;
    const perspective = 3.35;

    this.projected = [];

    for (const node of this.nodes) {
      const [nx, ny, nz] = rotateVec(node.n, cosY, sinY, cosX, sinX);
      if (nz < -0.14) continue;

      const [ux, uy] = rotateVec(node.u, cosY, sinY, cosX, sinX);
      const [vx, vy] = rotateVec(node.v, cosY, sinY, cosX, sinX);

      const perspScale = perspective / (perspective - nz * 0.40);
      const sx = cx + nx * R * perspScale;
      const sy = cy - ny * R * perspScale;

      const scaleU = (node.w * R * perspScale) / cardW;
      const scaleV = (node.h * R * perspScale) / cardH;

      const a = ux * scaleU;
      const b = -uy * scaleU;
      const c = vx * scaleV;
      const d = -vy * scaleV;

      this.projected.push({
        node,
        z: nz,
        sx,
        sy,
        a, b, c, d,
        cardW,
        cardH
      });
    }

    this.projected.sort((p1, p2) => p1.z - p2.z);

    // 4. Render each projected tile cleanly with zero overlap
    for (const p of this.projected) {
      const { node, z, sx, sy, a, b, c, d } = p;
      const el = node.el;
      const isHovered = this.hoveredNode === node;
      const inFilter = this.callbacks.isFilteredIn(el);
      const synthCount = this.callbacks.getSynthesisCount(el.symbol);

      ctx.save();
      ctx.transform(a, b, c, d, sx, sy);

      const limbAlpha = Math.max(0.14, Math.min(1, (z + 0.14) * 1.4));
      ctx.globalAlpha = inFilter ? limbAlpha : limbAlpha * 0.15;

      // Subtle elevation shadow for front-facing cards
      if (z > 0.25 && inFilter) {
        drawRoundedRect(ctx, -cardW / 2 + 1.5, -cardH / 2 + 3, cardW, cardH, 14);
        ctx.fillStyle = dark ? 'rgba(0, 0, 0, 0.34)' : 'rgba(20, 28, 38, 0.08)';
        ctx.fill();
      }

      // Tile surface
      drawRoundedRect(ctx, -cardW / 2, -cardH / 2, cardW, cardH, 14);
      ctx.fillStyle = dark
        ? (isHovered ? '#233040' : '#18222E')
        : (isHovered ? '#FFFFFF' : '#FDFCFA');
      ctx.fill();

      // Soft category header wash + crisp top accent bar
      ctx.save();
      ctx.clip();
      ctx.fillStyle = dark ? el.darkSoftColor : el.softColor;
      ctx.fillRect(-cardW / 2, -cardH / 2, cardW, 27);
      ctx.fillStyle = el.color;
      ctx.fillRect(-cardW / 2, -cardH / 2, cardW, 4.5);
      ctx.restore();

      // Refined hairline border (dashed for superheavy synthetic elements >= 104)
      drawRoundedRect(ctx, -cardW / 2 + 1.2, -cardH / 2 + 1.2, cardW - 2.4, cardH - 2.4, 13);
      ctx.strokeStyle = isHovered
        ? (dark ? '#FFFFFF' : '#171B21')
        : (synthCount > 0 ? '#0D7A72' : (dark ? 'rgba(255,255,255,0.16)' : el.color + '88'));
      ctx.lineWidth = isHovered ? 3.5 : (synthCount > 0 ? 3.2 : 1.9);
      if (el.number >= 104 && !isHovered) {
        ctx.setLineDash([6, 4]);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // Atomic number (top-left)
      ctx.fillStyle = dark ? '#E2E9F2' : '#1E242C';
      ctx.font = '700 14.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(String(el.number), -cardW / 2 + 9, -cardH / 2 + 8.5);

      // Atomic mass (top-right)
      ctx.fillStyle = dark ? '#9AA8B9' : '#5F6977';
      ctx.font = '500 11.5px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'right';
      const massStr = el.mass >= 100 ? Number(el.mass).toFixed(1) : Number(el.mass).toFixed(2);
      ctx.fillText(massStr, cardW / 2 - 9, -cardH / 2 + 10);

      // Element symbol (center bold)
      ctx.fillStyle = dark ? '#F5F8FC' : '#14181F';
      ctx.font = '800 37px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(el.symbol, 0, 5);

      // Element name (bottom)
      ctx.fillStyle = dark ? '#B8C4D4' : '#3C4654';
      ctx.font = '600 12px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.textBaseline = 'bottom';
      const shortName = el.name.length > 11 ? el.name.slice(0, 10) + '…' : el.name;
      ctx.fillText(shortName, 0, cardH / 2 - 7);

      // Synthesis quantity pill (positioned neatly in top-right corner badge without covering name)
      if (synthCount > 0) {
        const bx = cardW / 2 - 15;
        const by = cardH / 2 - 31;
        ctx.fillStyle = dark ? '#22C7B8' : '#0D7A72';
        drawRoundedRect(ctx, bx - 14, by - 10, 28, 20, 10);
        ctx.fill();
        ctx.fillStyle = dark ? '#061A18' : '#FFFFFF';
        ctx.font = '800 11.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`×${synthCount}`, bx, by + 0.5);
      }

      ctx.restore();
    }

    // 5. Spherical lighting & atmospheric limb shading
    const lightGrad = ctx.createRadialGradient(
      cx - R * 0.34, cy - R * 0.34, R * 0.04,
      cx, cy, R
    );
    lightGrad.addColorStop(0, dark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.24)');
    lightGrad.addColorStop(0.55, 'rgba(0,0,0,0)');
    lightGrad.addColorStop(0.86, dark ? 'rgba(0,0,0,0.26)' : 'rgba(20,28,38,0.08)');
    lightGrad.addColorStop(1, dark ? 'rgba(0,0,0,0.58)' : 'rgba(20,28,38,0.22)');
    ctx.fillStyle = lightGrad;
    ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

    ctx.restore();
  }
}
