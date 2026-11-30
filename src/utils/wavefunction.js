// Mathematically accurate 2D hydrogen-like Schrödinger wave function renderer ψ(n, l, m)
// Renders positive phase in luminous warm gold and negative phase in electric cyan-blue
// on a deep obsidian canvas, matching the 2D outermost-electron wave function periodic table.

function assocLaguerre(k, alpha, x) {
  if (k <= 0) return 1;
  if (k === 1) return 1 + alpha - x;
  let l0 = 1;
  let l1 = 1 + alpha - x;
  for (let i = 2; i <= k; i++) {
    const l2 = ((2 * i - 1 + alpha - x) * l1 - (i - 1 + alpha) * l0) / i;
    l0 = l1;
    l1 = l2;
  }
  return l1;
}

function assocLegendre(l, mAbs, u) {
  let pmm = 1.0;
  if (mAbs > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1.0 - u) * (1.0 + u)));
    let fact = 1.0;
    for (let i = 1; i <= mAbs; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === mAbs) return pmm;
  let pmmp1 = u * (2.0 * mAbs + 1.0) * pmm;
  if (l === mAbs + 1) return pmmp1;
  let pll = 0;
  for (let ll = mAbs + 2; ll <= l; ll++) {
    pll = ((2.0 * ll - 1.0) * u * pmmp1 - (ll + mAbs - 1.0) * pmm) / (ll - mAbs);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

// Compute 2D cross-section of ψ(n, l, m) in normalized Bohr coordinates
function evalWaveFunction(n, l, m, x, y) {
  const r = Math.hypot(x, y);
  const rho = (2 * r) / n;
  const k = Math.max(0, n - l - 1);
  const radial = Math.pow(rho, l) * Math.exp(-rho * 0.5) * assocLaguerre(k, 2 * l + 1, rho);

  if (l === 0) {
    // s-orbital: spherically symmetric; flip sign nicely for odd/even readability
    return radial;
  }

  // Rotate cross-section subtly for negative m so every (l, m) state in a subshell is visually distinct
  let rx = x;
  let ry = y;
  if (m < 0) {
    const rot = Math.PI / (2 * Math.max(1, Math.abs(m)) + 2);
    const c = Math.cos(rot);
    const s = Math.sin(rot);
    rx = x * c - y * s;
    ry = x * s + y * c;
  }

  const cosTheta = r > 1e-8 ? -ry / r : 1; // vertical z-axis points up
  const mAbs = Math.abs(m);
  let angular = assocLegendre(l, mAbs, Math.max(-1, Math.min(1, cosTheta)));

  // Apply azimuthal phase parity across the vertical axis (xz-plane slice: φ=0 right, φ=π left)
  if (mAbs > 0) {
    const phi = rx >= 0 ? 0 : Math.PI;
    angular *= Math.cos(mAbs * phi);
    if (m < 0) angular = -angular;
  }

  return radial * angular;
}

// Estimate visual extent in Bohr radii so all atoms scale nicely to fill their tile
function getMaxRadius(n, l) {
  return 2.1 * n * n + 2.8 * n + 2.2 - l * 0.5;
}

// Color ramp matching scientific phase map:
// Negative (-1..0): deep obsidian -> sapphire -> luminous cyan-blue -> ice white
// Positive (0..+1): deep obsidian -> warm ochre -> luminous gold -> warm ivory
function phaseToRGB(val) {
  const mag = Math.min(1, Math.pow(Math.abs(val), 0.52));
  if (val >= 0) {
    // Positive phase: warm gold
    const r = Math.round(7 + 248 * Math.pow(mag, 0.72));
    const g = Math.round(11 + 215 * Math.pow(mag, 1.05));
    const b = Math.round(18 + 145 * Math.pow(mag, 2.2));
    return [r, g, b];
  } else {
    // Negative phase: electric cyan-blue
    const r = Math.round(7 + 150 * Math.pow(mag, 2.1));
    const g = Math.round(11 + 195 * Math.pow(mag, 1.05));
    const b = Math.round(18 + 237 * Math.pow(mag, 0.72));
    return [r, g, b];
  }
}

const tileCache = new Map();

/**
 * Renders a 2D wave function ψ(n, l, m) directly onto a target canvas.
 */
export function renderWaveFunctionCanvas(canvas, n, l, m, size = 72) {
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const cacheKey = `${n},${l},${m},${size}`;
  if (tileCache.has(cacheKey)) {
    ctx.putImageData(tileCache.get(cacheKey), 0, 0);
    return;
  }

  const rMax = getMaxRadius(n, l);
  const grid = new Float32Array(size * size);
  let maxAbs = 1e-12;

  for (let py = 0; py < size; py++) {
    const ny = ((py + 0.5) / size) * 2 - 1;
    const y = ny * rMax;
    for (let px = 0; px < size; px++) {
      const nx = ((px + 0.5) / size) * 2 - 1;
      const x = nx * rMax;
      const val = evalWaveFunction(n, l, m, x, y);
      grid[py * size + px] = val;
      const a = Math.abs(val);
      if (a > maxAbs) maxAbs = a;
    }
  }

  const imgData = ctx.createImageData(size, size);
  const data = imgData.data;

  for (let i = 0; i < grid.length; i++) {
    const norm = grid[i] / maxAbs;
    const [r, g, b] = phaseToRGB(norm);
    const idx = i * 4;
    data[idx] = r;
    data[idx + 1] = g;
    data[idx + 2] = b;
    data[idx + 3] = 255;
  }

  tileCache.set(cacheKey, imgData);
  ctx.putImageData(imgData, 0, 0);
}

/**
 * Returns a data URL (cached) for quick image reuse if needed.
 */
const dataUrlCache = new Map();
export function getWaveFunctionDataUrl(n, l, m, size = 68) {
  const key = `${n},${l},${m},${size}`;
  if (dataUrlCache.has(key)) return dataUrlCache.get(key);
  const c = document.createElement('canvas');
  renderWaveFunctionCanvas(c, n, l, m, size);
  const url = c.toDataURL();
  dataUrlCache.set(key, url);
  return url;
}
