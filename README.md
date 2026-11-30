# Table of Elements Synthesis

An interactive periodic table and chemical compound synthesis web application featuring all **118 elements**, **three switchable visualization layouts** (3D Globe, Periodic Tree, and 2D Outermost Electron Wave Functions), full element inspection, classification filters, and a live **Compound Synthesis Lab**.

## Features

### 1. Three Interactive Periodic Table Layouts
- **3D Globe View**: All 118 elements wrapped onto a rotatable 3D sphere arranged by periodic bands (with Lanthanides and Actinides encircling the southern bands). Drag to rotate 360° with momentum, scroll to zoom, toggle auto-spin, or search an element to smoothly rotate directly to it.
- **Periodic Tree View**: Sequential 118-element tree structure — Hydrogen at the apex, 14 canopy tiers (elements 1–105), 2 trunk tiers (106–111), and a 7-element base (112–118) — with switchable **Category Colors** and **Tree Ornament** palettes.
- **2D Wave Functions View**: 18-column Periodic Table plotting mathematically calculated 2D hydrogen-like Schrödinger wave functions $\psi_{n,l,m}(r, \theta)$ of each element's outermost electron (warm gold = positive phase, cyan-blue = negative phase), plus a toggle to compare with the classic tabular layout.

### 2. Compound Synthesis Lab (+ Live PubChem Internet Lookup)
- Combine any elements with adjustable stoichiometry (e.g., **2 H + 1 O → H₂O Water**, **1 Na + 1 Cl → NaCl Table Salt**, **6 C + 12 H + 6 O → C₆H₁₂O₆ Glucose**).
- Toggle **Click Table to Add Elements** (or hold `Shift` + click) to pick atoms directly from the Globe, Tree, or Wave views.
- Includes a curated built-in catalog of **150+ real chemical compounds** (everyday compounds, acids, bases, salts, gases, minerals, organic molecules, biomolecules, semiconductors, alloys, and noble-gas compounds) with balanced formation equations, molar mass, bond types, melting/boiling points, uses, and safety notes.
- **Live NIH PubChem Lookup**: Query the free NIH PubChem PUG REST API directly from the app to discover real chemical compounds, IUPAC names, SMILES, and isomers on the internet for any elemental formula.

### 3. Complete Element Inspector
Click any element in any view to inspect:
- **Bohr Electron Shell Model** & high-resolution **2D Quantum Wave Function $\psi(n,l,m)$**
- Electron configuration, valence orbital, block, period, group
- Atomic mass, density, melting & boiling points (K and °C), electronegativity, atomic radius, ionization energy, oxidation states, discovery year & discoverer
- Summary, real-world uses, and clickable chips for all compounds containing that element

### 4. Chemical Classification & State Filters
Filter and highlight elements live across all three views by:
- **Broad class**: Metals, Metalloids, Nonmetals
- **All 10 chemical families**: Alkali Metals, Alkaline Earth Metals, Transition Metals, Post-Transition Metals, Metalloids, Reactive Nonmetals, Halogens, Noble Gases, Lanthanides, Actinides
- **State of matter at STP**: Solid, Liquid, Gas
- **Instant search** by name, symbol, atomic number, or real-world use

## Download & Install (Mobile & Desktop)

### Android App (`.apk`)
A signed, standalone Android app (`dist/Table-of-Elements-Synthesis.apk`, Android 7.0+ / API 24–35) is included and can be rebuilt anytime from `android/`:

```bash
bash scripts/build-apk.sh
```

Features full offline access to all 118 elements and 150+ compounds, hardware-accelerated 3D Globe with two-finger pinch-to-zoom, adaptive light/dark system bars, back-button navigation, and live NIH PubChem internet lookups.

### Installable PWA (iOS, Android & Desktop)
Host the repository via **GitHub Pages** (from `main`) or any HTTPS server:
- **Android / Desktop Chrome & Edge**: Tap the in-app **App** button or browser **Install** prompt.
- **iOS Safari**: Tap **Share → Add to Home Screen**.

### Standalone Offline HTML
Open `dist/Table-of-Elements-Synthesis-Offline.html` directly in any browser without a server, or rebuild it with:

```bash
python3 scripts/bundle-offline.py
```

## Running Locally

This is a zero-dependency vanilla HTML, CSS, and ES Modules web application. Serve it with any static HTTP server:

```bash
# Python
python3 -m http.server 8080

# or Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.
