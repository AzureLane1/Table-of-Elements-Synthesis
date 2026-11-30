// Comprehensive Chemical Compound Synthesis Database + Live PubChem Internet Lookup
import { ELEMENT_BY_SYMBOL } from './elements.js';

const SUBSCRIPT_MAP = {
  '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄',
  '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉'
};

export function toSubscript(str) {
  return String(str).replace(/\d/g, d => SUBSCRIPT_MAP[d] || d);
}

// Canonical Hill system key: C first, then H (if C present), then alphabetical
export function toHillKey(counts) {
  const entries = Object.entries(counts).filter(([, n]) => n > 0);
  if (entries.length === 0) return '';
  const hasC = entries.some(([sym]) => sym === 'C');
  entries.sort(([a], [b]) => {
    if (hasC) {
      if (a === 'C') return -1;
      if (b === 'C') return 1;
      if (a === 'H') return -1;
      if (b === 'H') return 1;
    }
    return a.localeCompare(b);
  });
  return entries.map(([sym, n]) => `${sym}${n > 1 ? n : ''}`).join('');
}

export function formatFormulaFromCounts(counts) {
  return toSubscript(toHillKey(counts));
}

export function calculateMolarMass(counts) {
  let total = 0;
  for (const [sym, n] of Object.entries(counts)) {
    const el = ELEMENT_BY_SYMBOL[sym];
    if (el && n > 0) total += el.mass * n;
  }
  return total;
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b);
}

export function reduceCounts(counts) {
  const vals = Object.values(counts).filter(n => n > 0);
  if (vals.length === 0) return { factor: 1, reduced: {} };
  const factor = vals.reduce((acc, v) => gcd(acc, v));
  const reduced = {};
  for (const [sym, n] of Object.entries(counts)) {
    if (n > 0) reduced[sym] = n / factor;
  }
  return { factor, reduced };
}

// Curated database of 115+ well-known real compounds
// Fields: counts, displayFormula, name, iupac, category, bondType, state, meltC, boilC,
//         equation, description, uses, hazard
export const COMPOUNDS = [
  // Everyday & Essential Liquids / Oxides
  {
    counts: { H: 2, O: 1 }, displayFormula: 'H₂O', name: 'Water', iupac: 'Oxidane',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Liquid', meltC: 0, boilC: 100,
    equation: '2 H₂ + O₂ → 2 H₂O',
    description: 'The universal solvent essential to all known life. Its bent molecular geometry (104.5°) and hydrogen bonding give it an unusually high boiling point and cause ice to float on liquid water.',
    uses: 'Hydration & biology, agriculture, hydroelectric power, cooling, universal chemical solvent',
    hazard: 'Non-toxic'
  },
  {
    counts: { H: 2, O: 2 }, displayFormula: 'H₂O₂', name: 'Hydrogen Peroxide', iupac: 'Dioxidane',
    category: 'Oxidizer', bondType: 'Polar Covalent', state: 'Liquid', meltC: -0.4, boilC: 150.2,
    equation: 'H₂ + O₂ → H₂O₂ (via anthraquinone process)',
    description: 'A pale blue liquid containing a weak oxygen–oxygen single bond that decomposes readily into water and oxygen gas.',
    uses: 'Antiseptic wound cleaning, paper & textile bleaching, hair lightening, rocket monopropellant',
    hazard: 'Strong oxidizer; corrosive at high concentrations'
  },
  {
    counts: { C: 1, O: 2 }, displayFormula: 'CO₂', name: 'Carbon Dioxide', iupac: 'Carbon dioxide',
    category: 'Gas', bondType: 'Nonpolar Covalent', state: 'Gas', meltC: -56.6, boilC: -78.5,
    equation: 'C + O₂ → CO₂',
    description: 'A linear molecule produced by respiration and combustion and absorbed by plants during photosynthesis. Forms "dry ice" when solid.',
    uses: 'Carbonated beverages, fire extinguishers, dry-ice refrigeration, plant photosynthesis, supercritical extraction',
    hazard: 'Asphyxiant at high concentrations; greenhouse gas'
  },
  {
    counts: { C: 1, O: 1 }, displayFormula: 'CO', name: 'Carbon Monoxide', iupac: 'Carbon monoxide',
    category: 'Gas', bondType: 'Polar Covalent (Triple Bond)', state: 'Gas', meltC: -205, boilC: -191.5,
    equation: '2 C + O₂ → 2 CO',
    description: 'A colorless, odorless gas formed by incomplete combustion of carbon. Binds to hemoglobin ~240 times more strongly than oxygen.',
    uses: 'Industrial synthesis gas (syngas), iron ore smelting in blast furnaces, acetic acid & methanol production',
    hazard: 'Highly toxic & flammable gas'
  },
  {
    counts: { O: 3 }, displayFormula: 'O₃', name: 'Ozone', iupac: 'Trioxygen',
    category: 'Gas', bondType: 'Resonant Covalent', state: 'Gas', meltC: -192.2, boilC: -112,
    equation: '3 O₂ + UV light / electric spark → 2 O₃',
    description: 'A pale blue triatomic allotrope of oxygen with a sharp smell. Shields Earth from harmful solar ultraviolet radiation in the stratosphere.',
    uses: 'Stratospheric UV protection, municipal water disinfection, industrial odor removal',
    hazard: 'Toxic respiratory irritant & powerful oxidizer'
  },
  {
    counts: { O: 2 }, displayFormula: 'O₂', name: 'Dioxygen (Oxygen Gas)', iupac: 'Dioxygen',
    category: 'Gas', bondType: 'Nonpolar Covalent', state: 'Gas', meltC: -218.8, boilC: -183,
    equation: '2 O → O₂',
    description: 'Diatomic paramagnetic oxygen gas making up 21% of Earth’s atmosphere and driving aerobic respiration and combustion.',
    uses: 'Breathing gas, medical therapy, steel furnaces, rocket oxidizer (LOX)',
    hazard: 'Supports vigorous combustion'
  },
  {
    counts: { H: 2 }, displayFormula: 'H₂', name: 'Dihydrogen (Hydrogen Gas)', iupac: 'Dihydrogen',
    category: 'Gas', bondType: 'Nonpolar Covalent', state: 'Gas', meltC: -259.2, boilC: -252.9,
    equation: '2 H → H₂',
    description: 'The lightest diatomic gas; colorless, odorless, and burns cleanly with oxygen to produce pure water.',
    uses: 'Ammonia synthesis, fuel cells, liquid rocket fuel, petroleum hydrocracking',
    hazard: 'Extremely flammable gas'
  },
  {
    counts: { N: 2 }, displayFormula: 'N₂', name: 'Dinitrogen (Nitrogen Gas)', iupac: 'Dinitrogen',
    category: 'Gas', bondType: 'Triple Covalent', state: 'Gas', meltC: -210, boilC: -195.8,
    equation: '2 N → N₂',
    description: 'Joined by one of the strongest triple bonds in chemistry (945 kJ/mol), making 78% of Earth’s air remarkably inert.',
    uses: 'Inert food packaging, electronics manufacturing, liquid nitrogen cryogenics',
    hazard: 'Simple asphyxiant in confined spaces'
  },
  {
    counts: { N: 1, H: 3 }, displayFormula: 'NH₃', name: 'Ammonia', iupac: 'Azane',
    category: 'Base', bondType: 'Polar Covalent', state: 'Gas', meltC: -77.7, boilC: -33.3,
    equation: 'N₂ + 3 H₂ ⇌ 2 NH₃ (Haber–Bosch process)',
    description: 'A pungent alkaline gas that feeds roughly half the world’s population by enabling synthetic nitrogen fertilizers.',
    uses: 'Agricultural fertilizers, household glass cleaners, industrial refrigeration, nitric acid synthesis',
    hazard: 'Corrosive & toxic pungent gas'
  },
  {
    counts: { N: 2, H: 4 }, displayFormula: 'N₂H₄', name: 'Hydrazine', iupac: 'Hydrazine',
    category: 'Industrial', bondType: 'Polar Covalent', state: 'Liquid', meltC: 2, boilC: 114,
    equation: '2 NH₃ + NaClO → N₂H₄ + NaCl + H₂O',
    description: 'A fuming, energetic nitrogen-hydrogen compound that decomposes exothermically over catalysts.',
    uses: 'Spacecraft orbital maneuvering thrusters, boiler corrosion inhibitor, pharmaceutical precursor',
    hazard: 'Highly toxic, carcinogenic, and flammable'
  },
  {
    counts: { N: 2, O: 1 }, displayFormula: 'N₂O', name: 'Nitrous Oxide (Laughing Gas)', iupac: 'Dinitrogen monoxide',
    category: 'Gas', bondType: 'Covalent', state: 'Gas', meltC: -90.8, boilC: -88.5,
    equation: 'NH₄NO₃ → N₂O + 2 H₂O',
    description: 'A sweet-smelling colorless gas with anesthetic and analgesic properties that also acts as a strong oxidizer at high heat.',
    uses: 'Dental & surgical anesthesia, whipped-cream aerosol propellant, hybrid rocket & motorsport oxidizer',
    hazard: 'Oxidizer; misuse causes B₁₂ deficiency and hypoxia'
  },
  {
    counts: { N: 1, O: 1 }, displayFormula: 'NO', name: 'Nitric Oxide', iupac: 'Nitrogen monoxide',
    category: 'Gas', bondType: 'Covalent Radical', state: 'Gas', meltC: -164, boilC: -152,
    equation: 'N₂ + O₂ → 2 NO (at lightning/engine temps)',
    description: 'A vital biological signaling molecule that dilates blood vessels (awarded the 1998 Nobel Prize in Medicine).',
    uses: 'Nitric acid production, neonatal pulmonary vasodilator therapy, semiconductor processing',
    hazard: 'Toxic; reacts rapidly with air to form NO₂'
  },
  {
    counts: { N: 1, O: 2 }, displayFormula: 'NO₂', name: 'Nitrogen Dioxide', iupac: 'Nitrogen dioxide',
    category: 'Gas', bondType: 'Covalent Radical', state: 'Gas', meltC: -9.3, boilC: 21.1,
    equation: '2 NO + O₂ → 2 NO₂',
    description: 'A reddish-brown pungent gas responsible for the brown haze in photochemical smog and a key intermediate in nitric acid manufacturing.',
    uses: 'Nitric acid synthesis, rocket oxidizer (as N₂O₄ dimer), nitrating agent',
    hazard: 'Very toxic pulmonary irritant & oxidizer'
  },

  // Salts & Everyday Ionic Compounds
  {
    counts: { Na: 1, Cl: 1 }, displayFormula: 'NaCl', name: 'Sodium Chloride (Table Salt)', iupac: 'Sodium chloride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 801, boilC: 1465,
    equation: '2 Na + Cl₂ → 2 NaCl',
    description: 'Forms cubic crystal lattices from explosive sodium metal and toxic chlorine gas — becoming an essential nutrient for animal life.',
    uses: 'Food seasoning & preservation, IV saline medicine, winter road de-icing, chlor-alkali chemical industry',
    hazard: 'Safe in dietary amounts'
  },
  {
    counts: { K: 1, Cl: 1 }, displayFormula: 'KCl', name: 'Potassium Chloride', iupac: 'Potassium chloride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 770, boilC: 1420,
    equation: '2 K + Cl₂ → 2 KCl',
    description: 'A white crystalline salt mined as potash and chemically analogous to table salt.',
    uses: 'Agricultural potash fertilizer, sodium-free salt substitute, medical potassium replenishment',
    hazard: 'Safe orally in small amounts; hazardous in high IV doses'
  },
  {
    counts: { Na: 1, H: 1, C: 1, O: 3 }, displayFormula: 'NaHCO₃', name: 'Baking Soda (Sodium Bicarbonate)', iupac: 'Sodium hydrogen carbonate',
    category: 'Everyday', bondType: 'Ionic / Covalent', state: 'Solid', meltC: 50, boilC: null,
    equation: 'Na₂CO₃ + CO₂ + H₂O → 2 NaHCO₃',
    description: 'A mild alkaline salt that releases CO₂ bubbles when heated or mixed with acids like vinegar or buttermilk.',
    uses: 'Baking leavening agent, heartburn antacid, gentle cleaning abrasive, dry-chemical fire extinguishers',
    hazard: 'Non-toxic'
  },
  {
    counts: { Na: 2, C: 1, O: 3 }, displayFormula: 'Na₂CO₃', name: 'Washing Soda (Soda Ash)', iupac: 'Sodium carbonate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 851, boilC: 1600,
    equation: '2 NaHCO₃ + heat → Na₂CO₃ + H₂O + CO₂',
    description: 'A strongly alkaline white salt crucial for lowering the melting point of silica during glassmaking.',
    uses: 'Glass manufacturing, laundry water softener, paper pulping, swimming pool pH raiser',
    hazard: 'Eye & skin irritant'
  },
  {
    counts: { Na: 1, O: 1, H: 1 }, displayFormula: 'NaOH', name: 'Sodium Hydroxide (Lye / Caustic Soda)', iupac: 'Sodium hydroxide',
    category: 'Base', bondType: 'Ionic', state: 'Solid', meltC: 323, boilC: 1388,
    equation: '2 Na + 2 H₂O → 2 NaOH + H₂',
    description: 'A classic strong base that dissolves exothermically in water and breaks down fats into soap (saponification).',
    uses: 'Soap & detergent making, drain cleaners, paper pulping, aluminum ore refining (Bayer process), pretzels',
    hazard: 'Severely corrosive to skin and eyes'
  },
  {
    counts: { K: 1, O: 1, H: 1 }, displayFormula: 'KOH', name: 'Potassium Hydroxide (Caustic Potash)', iupac: 'Potassium hydroxide',
    category: 'Base', bondType: 'Ionic', state: 'Solid', meltC: 360, boilC: 1327,
    equation: '2 K + 2 H₂O → 2 KOH + H₂',
    description: 'A hygroscopic strong alkali base prized for making liquid soaps and serving as the electrolyte in alkaline batteries.',
    uses: 'Alkaline battery electrolyte, soft/liquid soaps, biodiesel catalyst, potassium fertilizers',
    hazard: 'Severely corrosive'
  },
  {
    counts: { Na: 1, Cl: 1, O: 1 }, displayFormula: 'NaClO', name: 'Sodium Hypochlorite (Bleach)', iupac: 'Sodium hypochlorite',
    category: 'Everyday', bondType: 'Ionic', state: 'Liquid (aqueous)', meltC: 18, boilC: 101,
    equation: 'Cl₂ + 2 NaOH → NaClO + NaCl + H₂O',
    description: 'The active oxidizing agent in household liquid bleach, destroying microbes and organic stains.',
    uses: 'Household disinfection, laundry whitening, municipal water sanitation, endodontics',
    hazard: 'Corrosive oxidizer; never mix with ammonia or acids'
  },
  {
    counts: { Na: 1, F: 1 }, displayFormula: 'NaF', name: 'Sodium Fluoride', iupac: 'Sodium fluoride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 993, boilC: 1704,
    equation: '2 Na + F₂ → 2 NaF',
    description: 'A colorless ionic salt that strengthens tooth enamel by converting hydroxyapatite into acid-resistant fluorapatite.',
    uses: 'Toothpaste & cavity prevention, municipal water fluoridation, metallurgy flux',
    hazard: 'Toxic if ingested in large amounts'
  },
  {
    counts: { K: 1, I: 1 }, displayFormula: 'KI', name: 'Potassium Iodide', iupac: 'Potassium iodide',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 681, boilC: 1330,
    equation: '2 K + I₂ → 2 KI',
    description: 'A white ionic salt that supplies essential iodine and blocks radioactive iodine-131 uptake by the thyroid.',
    uses: 'Iodized salt, radiation emergency thyroid protection, photography, "elephant toothpaste" catalyst',
    hazard: 'Low toxicity'
  },
  {
    counts: { K: 1, N: 1, O: 3 }, displayFormula: 'KNO₃', name: 'Potassium Nitrate (Saltpeter)', iupac: 'Potassium nitrate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 334, boilC: 400,
    equation: 'KCl + HNO₃ → KNO₃ + HCl',
    description: 'A naturally occurring oxidizing salt historically famous as the main ingredient of black powder.',
    uses: 'Fertilizers, sensitive-teeth toothpaste, fireworks & black powder, cured meats, solar thermal salt storage',
    hazard: 'Strong oxidizer'
  },
  {
    counts: { N: 2, H: 4, O: 3 }, displayFormula: 'NH₄NO₃', name: 'Ammonium Nitrate', iupac: 'Ammonium nitrate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 169.6, boilC: 210,
    equation: 'NH₃ + HNO₃ → NH₄NO₃',
    description: 'A white crystalline nitrogen-rich salt that dissolves endothermically in water, making instant cold packs icy cold.',
    uses: 'High-nitrogen agricultural fertilizer, instant medical cold packs, mining explosives (ANFO)',
    hazard: 'Oxidizer; explosive under intense heat or confinement'
  },
  {
    counts: { N: 1, H: 4, Cl: 1 }, displayFormula: 'NH₄Cl', name: 'Ammonium Chloride (Sal Ammoniac)', iupac: 'Ammonium chloride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 338, boilC: 520,
    equation: 'NH₃ + HCl → NH₄Cl',
    description: 'Forms dramatic white smoke directly when ammonia and hydrogen chloride gases meet.',
    uses: 'Dry-cell battery electrolyte, soldering iron flux, Nordic salty licorice (salmiak), fertilizers',
    hazard: 'Mild irritant'
  },
  {
    counts: { K: 1, Mn: 1, O: 4 }, displayFormula: 'KMnO₄', name: 'Potassium Permanganate', iupac: 'Potassium manganate(VII)',
    category: 'Oxidizer', bondType: 'Ionic', state: 'Solid', meltC: 240, boilC: null,
    equation: '2 MnO₂ + 4 KOH + O₂ → 2 K₂MnO₄ → KMnO₄',
    description: 'Dark purple-bronze needle crystals that dissolve into an intensely magenta solution; a powerhouse oxidizing agent.',
    uses: 'Water treatment (iron & odor removal), antiseptic dermatology washes, organic synthesis, chemical fire starter',
    hazard: 'Strong oxidizer; stains skin brown'
  },
  {
    counts: { Li: 2, C: 1, O: 3 }, displayFormula: 'Li₂CO₃', name: 'Lithium Carbonate', iupac: 'Lithium carbonate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 723, boilC: 1310,
    equation: '2 LiOH + CO₂ → Li₂CO₃ + H₂O',
    description: 'The primary industrial precursor for lithium-ion battery cathodes and a foundational psychiatric medicine.',
    uses: 'Lithium-ion battery production, bipolar disorder medication, low-expansion ceramics & glass',
    hazard: 'Harmful if swallowed in excess'
  },
  {
    counts: { Li: 1, Co: 1, O: 2 }, displayFormula: 'LiCoO₂', name: 'Lithium Cobalt Oxide', iupac: 'Lithium cobalt(III) oxide',
    category: 'Industrial', bondType: 'Layered Ionic', state: 'Solid', meltC: 1130, boilC: null,
    equation: 'Li₂CO₃ + 2 CoCO₃ + ½ O₂ → 2 LiCoO₂ + 3 CO₂',
    description: 'The Nobel-Prize-winning layered intercalation cathode material that enabled modern smartphones and laptops.',
    uses: 'Rechargeable lithium-ion batteries in phones, tablets, laptops, and cameras',
    hazard: 'Skin & respiratory sensitizer'
  },

  // Acids
  {
    counts: { H: 1, Cl: 1 }, displayFormula: 'HCl', name: 'Hydrochloric Acid (Hydrogen Chloride)', iupac: 'Chlorane',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Gas / Aqueous', meltC: -114.2, boilC: -85.1,
    equation: 'H₂ + Cl₂ → 2 HCl',
    description: 'A classic strong monoprotic acid — secreted naturally in human stomach gastric juice to digest food and kill pathogens.',
    uses: 'Steel pickling, PVC plastic production, pH control, household masonry cleaning, human digestion',
    hazard: 'Highly corrosive strong acid'
  },
  {
    counts: { H: 2, S: 1, O: 4 }, displayFormula: 'H₂SO₄', name: 'Sulfuric Acid', iupac: 'Sulfuric acid',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Liquid', meltC: 10.3, boilC: 337,
    equation: '2 SO₂ + O₂ + 2 H₂O → 2 H₂SO₄ (Contact process)',
    description: 'Often called the "king of chemicals" — the world’s highest-volume industrial chemical; a dense, oily, fiercely dehydrating strong acid.',
    uses: 'Phosphate fertilizer manufacturing, car lead-acid batteries, mineral processing, oil refining',
    hazard: 'Extremely corrosive; reacts violently with water'
  },
  {
    counts: { H: 1, N: 1, O: 3 }, displayFormula: 'HNO₃', name: 'Nitric Acid (Aqua Fortis)', iupac: 'Nitric acid',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Liquid', meltC: -42, boilC: 83,
    equation: '3 NO₂ + H₂O → 2 HNO₃ + NO (Ostwald process)',
    description: 'A fuming strong oxidizing acid capable of dissolving copper and silver; mixed with HCl it forms aqua regia, which dissolves gold.',
    uses: 'Ammonium nitrate fertilizers, nylon & polymer precursors, metal etching, rocket oxidizer',
    hazard: 'Extremely corrosive & strong oxidizer'
  },
  {
    counts: { H: 3, P: 1, O: 4 }, displayFormula: 'H₃PO₄', name: 'Phosphoric Acid', iupac: 'Phosphoric acid',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Solid / Syrup', meltC: 42.4, boilC: 158,
    equation: 'P₄O₁₀ + 6 H₂O → 4 H₃PO₄',
    description: 'A triprotic acid that gives cola sodas their crisp tartness and forms the phosphate backbone of DNA.',
    uses: 'Fertilizers, cola beverage acidulant, rust converter on steel, dental enamel etching',
    hazard: 'Corrosive when concentrated'
  },
  {
    counts: { H: 1, F: 1 }, displayFormula: 'HF', name: 'Hydrofluoric Acid (Hydrogen Fluoride)', iupac: 'Fluorane',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Gas / Liquid', meltC: -83.6, boilC: 19.5,
    equation: 'CaF₂ + H₂SO₄ → 2 HF + CaSO₄',
    description: 'A uniquely dangerous weak acid that dissolves glass (SiO₂) effortlessly and penetrates tissue to bind blood calcium.',
    uses: 'Semiconductor silicon wafer etching, frosted glass etching, Teflon & fluorochemical production, oil refining',
    hazard: 'Acutely toxic & deeply penetrating corrosive'
  },
  {
    counts: { H: 2, C: 1, O: 3 }, displayFormula: 'H₂CO₃', name: 'Carbonic Acid', iupac: 'Carbonic acid',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Aqueous', meltC: null, boilC: null,
    equation: 'CO₂ + H₂O ⇌ H₂CO₃',
    description: 'The gentle fizzing acid in sparkling water that buffers human blood pH and carves limestone caves over millennia.',
    uses: 'Carbonated drinks, blood pH buffering system, ocean carbon cycle & cave formation',
    hazard: 'Non-toxic weak acid'
  },
  {
    counts: { H: 3, B: 1, O: 3 }, displayFormula: 'H₃BO₃', name: 'Boric Acid', iupac: 'Boric acid',
    category: 'Acid', bondType: 'Covalent', state: 'Solid', meltC: 170.9, boilC: 300,
    equation: 'Na₂B₄O₇·10H₂O + 2 HCl → 4 H₃BO₃ + 2 NaCl + 5 H₂O',
    description: 'A mild white crystalline Lewis acid that turns flames bright emerald green and absorbs stray neutrons.',
    uses: 'Pressurized-water nuclear reactor neutron absorber, fiberglass & LCD glass, antiseptic eyewash, pest control',
    hazard: 'Toxic if ingested'
  },
  {
    counts: { H: 1, C: 1, N: 1 }, displayFormula: 'HCN', name: 'Hydrogen Cyanide', iupac: 'Formonitrile',
    category: 'Acid', bondType: 'Covalent', state: 'Liquid / Gas', meltC: -13.3, boilC: 25.6,
    equation: '2 CH₄ + 2 NH₃ + 3 O₂ → 2 HCN + 6 H₂O',
    description: 'A volatile liquid with a faint bitter-almond odor; a vital industrial building block for nylon and acrylics despite extreme toxicity.',
    uses: 'Nylon-6,6 & PMMA acrylic plastic precursors, gold/silver mining cyanide salts, chelating agents',
    hazard: 'Extremely toxic & flammable'
  },

  // Minerals, Oxides & Earth Materials
  {
    counts: { Si: 1, O: 2 }, displayFormula: 'SiO₂', name: 'Silicon Dioxide (Quartz / Silica)', iupac: 'Silicon dioxide',
    category: 'Mineral', bondType: 'Covalent Network', state: 'Solid', meltC: 1713, boilC: 2950,
    equation: 'Si + O₂ → SiO₂',
    description: 'The major constituent of beach sand, quartz crystal, amethyst, and flint — forming a rigid 3D tetrahedral network.',
    uses: 'Window & optical glass, concrete & mortar, quartz watch oscillators, fiber optics, silica gel desiccants',
    hazard: 'Fine crystalline silica dust is an inhalation hazard'
  },
  {
    counts: { Ca: 1, C: 1, O: 3 }, displayFormula: 'CaCO₃', name: 'Calcium Carbonate (Limestone / Chalk / Marble)', iupac: 'Calcium carbonate',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 825, boilC: null,
    equation: 'CaO + CO₂ → CaCO₃',
    description: 'Builds seashells, pearls, coral reefs, eggshells, limestone cliffs, and classical marble sculptures.',
    uses: 'Cement & construction marble, blackboard chalk, antacid tablets, paper whitener, calcium supplements',
    hazard: 'Non-toxic'
  },
  {
    counts: { Ca: 1, O: 1 }, displayFormula: 'CaO', name: 'Calcium Oxide (Quicklime)', iupac: 'Calcium oxide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 2572, boilC: 2850,
    equation: 'CaCO₃ + heat → CaO + CO₂',
    description: 'Glows brilliantly white when heated ("limelight" of 19th-century theaters) and reacts intensely with water to make slaked lime.',
    uses: 'Portland cement, steelmaking flux, soil pH stabilization, flue-gas desulfurization, self-heating meal packs',
    hazard: 'Corrosive; exothermic reaction with water'
  },
  {
    counts: { Ca: 1, O: 2, H: 2 }, displayFormula: 'Ca(OH)₂', name: 'Calcium Hydroxide (Slaked Lime)', iupac: 'Calcium dihydroxide',
    category: 'Base', bondType: 'Ionic', state: 'Solid', meltC: 580, boilC: null,
    equation: 'CaO + H₂O → Ca(OH)₂',
    description: 'A traditional white alkaline powder whose clear aqueous solution ("limewater") turns milky when CO₂ bubbles through it.',
    uses: 'Mortar & plaster, corn nixtamalization (tortillas), water softening, dental root-canal dressings',
    hazard: 'Skin & eye irritant'
  },
  {
    counts: { Ca: 1, S: 1, O: 4 }, displayFormula: 'CaSO₄', name: 'Calcium Sulfate (Gypsum / Plaster of Paris)', iupac: 'Calcium sulfate',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 1460, boilC: null,
    equation: 'CaCO₃ + H₂SO₄ → CaSO₄ + H₂O + CO₂',
    description: 'A soft mineral famous for setting rapidly into solid casts when mixed with water.',
    uses: 'Drywall/sheetrock, orthopedic casts & sculptures, tofu coagulant, soil conditioner, brewing water mineral',
    hazard: 'Non-toxic'
  },
  {
    counts: { Ca: 1, Cl: 2 }, displayFormula: 'CaCl₂', name: 'Calcium Chloride', iupac: 'Calcium chloride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 775, boilC: 1935,
    equation: 'CaCO₃ + 2 HCl → CaCl₂ + H₂O + CO₂',
    description: 'An intensely hygroscopic salt that pulls moisture straight out of humid air and melts ice down to −25 °C.',
    uses: 'Cold-weather road de-icing, moisture absorbers (DampRid), cheese firming, concrete acceleration',
    hazard: 'Eye irritant'
  },
  {
    counts: { Al: 2, O: 3 }, displayFormula: 'Al₂O₃', name: 'Aluminum Oxide (Alumina / Sapphire / Ruby)', iupac: 'Dialuminum trioxide',
    category: 'Mineral', bondType: 'Ionic / Covalent', state: 'Solid', meltC: 2072, boilC: 2977,
    equation: '4 Al + 3 O₂ → 2 Al₂O₃',
    description: 'An ultra-hard ceramic (Mohs 9 — second only to diamond) known as corundum; trace chromium makes ruby, iron/titanium makes sapphire.',
    uses: 'Sandpaper abrasives, scratch-proof watch crystals, laser rubies, spark-plug ceramics, aluminum smelting',
    hazard: 'Low toxicity'
  },
  {
    counts: { Fe: 2, O: 3 }, displayFormula: 'Fe₂O₃', name: 'Iron(III) Oxide (Rust / Hematite)', iupac: 'Diiron trioxide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 1565, boilC: null,
    equation: '4 Fe + 3 O₂ → 2 Fe₂O₃',
    description: 'Gives rust its reddish-brown color, Mars its dusty red surface, and serves as the primary ore for global steel production.',
    uses: 'Iron & steel ore (hematite), red ochre & terracotta pigments, thermite welding, magnetic tape & jeweler’s rouge',
    hazard: 'Non-toxic'
  },
  {
    counts: { Fe: 3, O: 4 }, displayFormula: 'Fe₃O₄', name: 'Iron(II,III) Oxide (Magnetite)', iupac: 'Triiron tetraoxide',
    category: 'Mineral', bondType: 'Mixed-Valence Ionic', state: 'Solid', meltC: 1597, boilC: null,
    equation: '3 Fe + 2 O₂ → Fe₃O₄',
    description: 'The most magnetic naturally occurring mineral on Earth (lodestone), used by early mariners for the first compasses and by migrating birds.',
    uses: 'Magnetic nanoparticles & ferrofluids, iron ore, MRI contrast research, black protective gun-bluing patina',
    hazard: 'Non-toxic'
  },
  {
    counts: { Fe: 1, S: 2 }, displayFormula: 'FeS₂', name: 'Iron Disulfide (Pyrite / Fool’s Gold)', iupac: 'Iron(II) disulfide',
    category: 'Mineral', bondType: 'Ionic / Covalent', state: 'Solid', meltC: 1177, boilC: null,
    equation: 'Fe + 2 S → FeS₂',
    description: 'Forms mirror-flat brassy cubic crystals that famously fooled prospectors; strikes bright sparks against steel.',
    uses: 'Sulfuric acid feedstock, lithium-iron-disulfide AA batteries, historical flintlock spark source',
    hazard: 'Non-toxic solid (generates acid mine drainage when weathered)'
  },
  {
    counts: { Ti: 1, O: 2 }, displayFormula: 'TiO₂', name: 'Titanium Dioxide', iupac: 'Titanium(IV) oxide',
    category: 'Mineral', bondType: 'Ionic / Covalent', state: 'Solid', meltC: 1843, boilC: 2972,
    equation: 'Ti + O₂ → TiO₂',
    description: 'The brightest, highest-refractive-index white pigment ever mass-produced, scattering visible light while absorbing UV rays.',
    uses: 'White house & car paint, mineral UV sunscreen, paper & plastic brightener, self-cleaning photocatalytic glass',
    hazard: 'Inert; avoid inhaling ultrafine powder'
  },
  {
    counts: { Zn: 1, O: 1 }, displayFormula: 'ZnO', name: 'Zinc Oxide', iupac: 'Zinc oxide',
    category: 'Mineral', bondType: 'Ionic / Semiconductor', state: 'Solid', meltC: 1975, boilC: 2360,
    equation: '2 Zn + O₂ → 2 ZnO',
    description: 'A versatile white wide-bandgap semiconductor powder that blocks broad-spectrum UVA/UVB sunlight and soothes skin.',
    uses: 'Reef-safe sunscreens & diaper creams, rubber tire vulcanization, ceramics, transparent UV-blocking coatings',
    hazard: 'Non-toxic'
  },
  {
    counts: { Mg: 1, O: 1 }, displayFormula: 'MgO', name: 'Magnesium Oxide (Magnesia)', iupac: 'Magnesium oxide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 2852, boilC: 3600,
    equation: '2 Mg + O₂ → 2 MgO',
    description: 'A brilliant white refractory powder formed when magnesium ribbon burns with a dazzling flame.',
    uses: 'Furnace refractory bricks, heartburn antacids & supplements, fireproof wallboard, gymnast grip chalk',
    hazard: 'Low toxicity'
  },
  {
    counts: { Mg: 1, O: 2, H: 2 }, displayFormula: 'Mg(OH)₂', name: 'Magnesium Hydroxide (Milk of Magnesia)', iupac: 'Magnesium dihydroxide',
    category: 'Base', bondType: 'Ionic', state: 'Solid', meltC: 350, boilC: null,
    equation: 'Mg²⁺ + 2 OH⁻ → Mg(OH)₂',
    description: 'A mildly alkaline white suspension that gently neutralizes excess stomach acid and releases cooling water vapor in fires.',
    uses: 'Over-the-counter antacid & laxative, halogen-free plastic flame retardant, wastewater acid neutralizer',
    hazard: 'Safe in medical doses'
  },
  {
    counts: { Mg: 1, S: 1, O: 4 }, displayFormula: 'MgSO₄', name: 'Magnesium Sulfate (Epsom Salt)', iupac: 'Magnesium sulfate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 1124, boilC: null,
    equation: 'MgO + H₂SO₄ → MgSO₄ + H₂O',
    description: 'Named after a bitter saline spring in Epsom, England; dissolves cleanly in warm bathwater and supplies magnesium to crops.',
    uses: 'Soothing Epsom bath salts, emergency preeclampsia medicine, agriculture, laboratory organic drying agent',
    hazard: 'Low toxicity'
  },
  {
    counts: { Cu: 1, S: 1, O: 4 }, displayFormula: 'CuSO₄', name: 'Copper(II) Sulfate (Blue Vitriol)', iupac: 'Copper(II) sulfate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 110, boilC: 650,
    equation: 'Cu + 2 H₂SO₄ → CuSO₄ + SO₂ + 2 H₂O',
    description: 'White when anhydrous and instantly turns vibrant sky-blue upon absorbing water — a classic classroom crystal-growing favorite.',
    uses: 'Vineyard fungicide (Bordeaux mixture), copper electroplating, algae control, chemistry water-detection test',
    hazard: 'Toxic to aquatic life; harmful if swallowed'
  },
  {
    counts: { Cu: 1, O: 1 }, displayFormula: 'CuO', name: 'Copper(II) Oxide', iupac: 'Copper(II) oxide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 1326, boilC: 2000,
    equation: '2 Cu + O₂ → 2 CuO',
    description: 'A black powdery oxide of copper that imparts blue, green, or red glazes to ceramics and forms high-temperature superconductors.',
    uses: 'Ceramic & glass colorants, wood preservatives, dry-cell batteries, YBCO superconductor precursor',
    hazard: 'Harmful to aquatic life'
  },
  {
    counts: { Ag: 1, N: 1, O: 3 }, displayFormula: 'AgNO₃', name: 'Silver Nitrate', iupac: 'Silver(I) nitrate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 212, boilC: 440,
    equation: '3 Ag + 4 HNO₃ → 3 AgNO₃ + NO + 2 H₂O',
    description: 'A light-sensitive silver salt used to deposit mirror coatings on glass and detect chloride ions instantly.',
    uses: 'Photographic film synthesis, mirror silvering, medical cauterization sticks, analytical halide testing',
    hazard: 'Corrosive oxidizer; stains skin black'
  },
  {
    counts: { Ag: 1, Cl: 1 }, displayFormula: 'AgCl', name: 'Silver Chloride', iupac: 'Silver(I) chloride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 455, boilC: 1547,
    equation: 'AgNO₃ + NaCl → AgCl↓ + NaNO₃',
    description: 'An insoluble white salt that darkens reversibly in sunlight — the chemical magic behind photochromic Transition lenses.',
    uses: 'Photochromic sunglasses, classic photographic paper, reference electrochemistry electrodes, infrared optics',
    hazard: 'Low toxicity'
  },
  {
    counts: { Ba: 1, S: 1, O: 4 }, displayFormula: 'BaSO₄', name: 'Barium Sulfate (Barite)', iupac: 'Barium sulfate',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 1580, boilC: 1600,
    equation: 'BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2 NaCl',
    description: 'So extraordinarily insoluble that it passes safely through the human digestive tract while blocking X-rays vividly.',
    uses: 'Medical GI tract X-ray imaging, dense oil-drilling mud, white paint extender, radiation-shielding concrete',
    hazard: 'Non-toxic (insoluble)'
  },
  {
    counts: { Pb: 1, S: 1 }, displayFormula: 'PbS', name: 'Lead(II) Sulfide (Galena)', iupac: 'Lead(II) sulfide',
    category: 'Mineral', bondType: 'Ionic / Semiconductor', state: 'Solid', meltC: 1118, boilC: 1281,
    equation: 'Pb + S → PbS',
    description: 'Silvery cubic metallic crystals that served as the very first crystal-radio semiconductor detectors.',
    uses: 'Primary lead ore, infrared thermal & astronomy detectors, historic crystal-radio diodes',
    hazard: 'Lead toxicity hazard'
  },
  {
    counts: { Hg: 1, S: 1 }, displayFormula: 'HgS', name: 'Mercury(II) Sulfide (Cinnabar / Vermilion)', iupac: 'Mercury(II) sulfide',
    category: 'Mineral', bondType: 'Covalent / Ionic', state: 'Solid', meltC: 583, boilC: null,
    equation: 'Hg + S → HgS',
    description: 'A striking scarlet-red crystal prized by ancient artists as vermilion pigment and mined as the chief ore of mercury.',
    uses: 'Primary mercury ore, historic lacquerware & vermilion pigment (now replaced by safer alternatives)',
    hazard: 'Toxic heavy metal compound'
  },
  {
    counts: { Zr: 1, O: 2 }, displayFormula: 'ZrO₂', name: 'Zirconium Dioxide (Zirconia)', iupac: 'Zirconium(IV) oxide',
    category: 'Mineral', bondType: 'Ionic / Ceramic', state: 'Solid', meltC: 2715, boilC: 4300,
    equation: 'Zr + O₂ → ZrO₂',
    description: 'An ultra-tough "ceramic steel" that mimics diamond optically in cubic zirconia form and resists shattering.',
    uses: 'Cubic zirconia gemstones, ceramic kitchen knives, dental crowns & implants, car oxygen sensors, thermal barriers',
    hazard: 'Non-toxic & biocompatible'
  },
  {
    counts: { U: 1, O: 2 }, displayFormula: 'UO₂', name: 'Uranium Dioxide', iupac: 'Uranium(IV) oxide',
    category: 'Industrial', bondType: 'Ionic Ceramic', state: 'Solid', meltC: 2865, boilC: 3542,
    equation: 'U + O₂ → UO₂',
    description: 'A dense black refractory ceramic sintered into fingertip-sized pellets that fuel commercial nuclear power reactors.',
    uses: 'Commercial nuclear reactor fuel pellets, radiation shielding',
    hazard: 'Radioactive & chemically toxic heavy metal'
  },
  {
    counts: { U: 1, F: 6 }, displayFormula: 'UF₆', name: 'Uranium Hexafluoride', iupac: 'Hexafluorouranium',
    category: 'Industrial', bondType: 'Octahedral Covalent', state: 'Solid (sublimes)', meltC: 64.1, boilC: 56.5,
    equation: 'UF₄ + F₂ → UF₆',
    description: 'A volatile crystalline solid that sublimes directly into a heavy gas at just 56.5 °C, allowing uranium isotope separation in centrifuges.',
    uses: 'Uranium-235 enrichment for nuclear power',
    hazard: 'Radioactive, toxic, and reacts violently with moisture to form HF'
  },

  // Sulfur, Phosphorus, Silicon & Halogen Compounds
  {
    counts: { S: 1, O: 2 }, displayFormula: 'SO₂', name: 'Sulfur Dioxide', iupac: 'Sulfur dioxide',
    category: 'Gas', bondType: 'Polar Covalent', state: 'Gas', meltC: -72, boilC: -10,
    equation: 'S + O₂ → SO₂',
    description: 'A sharp-smelling volcanic gas produced by burning sulfur or coal; used in tiny amounts to preserve wine and dried apricots.',
    uses: 'Sulfuric acid precursor, wine & dried-fruit antioxidant preservative, paper bleaching',
    hazard: 'Toxic gas; causes acid rain'
  },
  {
    counts: { S: 1, O: 3 }, displayFormula: 'SO₃', name: 'Sulfur Trioxide', iupac: 'Sulfur trioxide',
    category: 'Industrial', bondType: 'Trigonal Planar Covalent', state: 'Liquid / Solid', meltC: 16.9, boilC: 45,
    equation: '2 SO₂ + O₂ → 2 SO₃ (V₂O₅ catalyst)',
    description: 'The direct anhydride of sulfuric acid, fuming furiously on contact with humid air.',
    uses: 'Industrial sulfuric acid production, detergent sulfonation',
    hazard: 'Violently corrosive; reacts explosively with water'
  },
  {
    counts: { H: 2, S: 1 }, displayFormula: 'H₂S', name: 'Hydrogen Sulfide', iupac: 'Sulfane',
    category: 'Gas', bondType: 'Polar Covalent', state: 'Gas', meltC: -85.5, boilC: -60,
    equation: 'H₂ + S → H₂S',
    description: 'A flammable gas unmistakable at trace levels for its rotten-egg smell from volcanic vents and organic decay.',
    uses: 'Elemental sulfur recovery (Claus process), heavy-water production, analytical metal precipitation',
    hazard: 'Highly toxic & flammable gas (deadens sense of smell at high levels)'
  },
  {
    counts: { S: 1, F: 6 }, displayFormula: 'SF₆', name: 'Sulfur Hexafluoride', iupac: 'Hexafluoro-λ⁶-sulfane',
    category: 'Gas', bondType: 'Octahedral Covalent', state: 'Gas', meltC: -50.8, boilC: -63.8,
    equation: 'S + 3 F₂ → SF₆',
    description: 'An extraordinarily dense, inert gas five times heavier than air — famous for making tin-foil boats float on invisible gas and deepening voices.',
    uses: 'High-voltage circuit breaker electrical insulation, semiconductor plasma etching, eye surgery tamponade',
    hazard: 'Non-toxic asphyxiant; extremely potent greenhouse gas'
  },
  {
    counts: { P: 1, H: 3 }, displayFormula: 'PH₃', name: 'Phosphine', iupac: 'Phosphane',
    category: 'Gas', bondType: 'Polar Covalent', state: 'Gas', meltC: -133.8, boilC: -87.7,
    equation: 'P₄ + 3 NaOH + 3 H₂O → PH₃ + 3 NaH₂PO₂',
    description: 'A flammable phosphorus analog of ammonia used as an ultra-pure semiconductor dopant.',
    uses: 'n-type silicon semiconductor doping, grain silo fumigation, organophosphorus synthesis',
    hazard: 'Extremely toxic & spontaneously flammable when impure'
  },
  {
    counts: { Si: 1, C: 1 }, displayFormula: 'SiC', name: 'Silicon Carbide (Carborundum / Moissanite)', iupac: 'Silicon carbide',
    category: 'Semiconductor', bondType: 'Covalent Network', state: 'Solid', meltC: 2730, boilC: null,
    equation: 'SiO₂ + 3 C → SiC + 2 CO (Acheson process)',
    description: 'Nearly as hard as diamond (Mohs 9.5) and naturally found in meteorites as sparkling moissanite; handles huge electric vehicle voltages.',
    uses: 'EV power inverters & wide-bandgap semiconductors, ceramic brake discs, sandpaper, moissanite gemstones, body armor',
    hazard: 'Non-toxic'
  },
  {
    counts: { Si: 1, H: 4 }, displayFormula: 'SiH₄', name: 'Silane', iupac: 'Silane',
    category: 'Semiconductor', bondType: 'Tetrahedral Covalent', state: 'Gas', meltC: -185, boilC: -112,
    equation: 'Si + 2 H₂ → SiH₄ (catalyzed)',
    description: 'The silicon counterpart of methane — spontaneously ignites on contact with air to deposit ultra-pure silicon films.',
    uses: 'Depositing thin-film silicon in solar panels and microchips, glass water-repellent coatings',
    hazard: 'Pyrophoric gas (ignites spontaneously in air)'
  },
  {
    counts: { W: 1, C: 1 }, displayFormula: 'WC', name: 'Tungsten Carbide', iupac: 'Tungsten carbide',
    category: 'Industrial', bondType: 'Interstitial Covalent/Metallic', state: 'Solid', meltC: 2870, boilC: 6000,
    equation: 'W + C → WC (1400–2000 °C)',
    description: 'Twice as stiff as steel and nearly as hard as diamond — the go-to material for industrial machining and scratch-proof rings.',
    uses: 'CNC cutting tools & masonry drill bits, ballpoint pen tips, scratch-resistant jewelry rings, mining bits',
    hazard: 'Inert solid; avoid inhaling cobalt-bound dust'
  },
  {
    counts: { B: 1, N: 1 }, displayFormula: 'BN', name: 'Boron Nitride', iupac: 'Boron nitride',
    category: 'Industrial', bondType: 'Covalent Network', state: 'Solid', meltC: 2973, boilC: null,
    equation: 'B₂O₃ + 2 NH₃ → 2 BN + 3 H₂O',
    description: 'Isoelectronic with carbon: forms slippery white "white graphite" sheets or cubic BN, the second-hardest synthetic material after diamond.',
    uses: 'High-temperature dry lubricants, cosmetics, thermal pads in electronics, super-hard industrial abrasives',
    hazard: 'Non-toxic'
  },
  {
    counts: { Ga: 1, N: 1 }, displayFormula: 'GaN', name: 'Gallium Nitride', iupac: 'Gallium nitride',
    category: 'Semiconductor', bondType: 'Polar Covalent', state: 'Solid', meltC: 2500, boilC: null,
    equation: '2 Ga + 2 NH₃ → 2 GaN + 3 H₂',
    description: 'The Nobel-Prize-winning wide-bandgap semiconductor that unlocked efficient blue & white LED lighting and ultra-compact USB-C fast chargers.',
    uses: 'White/blue LEDs, Blu-ray lasers, compact GaN fast phone/laptop chargers, 5G RF amplifiers',
    hazard: 'Inert solid'
  },
  {
    counts: { Ga: 1, As: 1 }, displayFormula: 'GaAs', name: 'Gallium Arsenide', iupac: 'Gallium arsenide',
    category: 'Semiconductor', bondType: 'Covalent Semiconductor', state: 'Solid', meltC: 1238, boilC: null,
    equation: 'Ga + As → GaAs',
    description: 'A direct-bandgap semiconductor with much faster electron mobility than silicon and high radiation resistance.',
    uses: 'Smartphone RF power amplifiers, Mars rover & satellite solar panels, infrared & red laser diodes',
    hazard: 'Contains arsenic; handle wafer dust safely'
  },
  {
    counts: { Xe: 1, F: 4 }, displayFormula: 'XeF₄', name: 'Xenon Tetrafluoride', iupac: 'Tetrafluoroxenon',
    category: 'Exotic', bondType: 'Square Planar Covalent', state: 'Solid', meltC: 117.1, boilC: 115.7,
    equation: 'Xe + 2 F₂ → XeF₄ (400 °C, 6 atm)',
    description: 'The very first binary compound of a noble gas ever discovered (1962), shattering the textbook myth that noble gases can never react!',
    uses: 'Gentle fluorinating reagent in specialized synthesis, silicon etching in MEMS micro-engineering',
    hazard: 'Strong oxidizer; reacts with water to produce HF'
  },
  {
    counts: { Xe: 1, F: 2 }, displayFormula: 'XeF₂', name: 'Xenon Difluoride', iupac: 'Difluoroxenon',
    category: 'Exotic', bondType: 'Linear Covalent', state: 'Solid', meltC: 128.6, boilC: 114.3,
    equation: 'Xe + F₂ + UV light → XeF₂',
    description: 'A dense, white crystalline noble-gas compound formed simply by exposing xenon and fluorine gases to sunlight.',
    uses: 'Isotropic dry-etching of silicon MEMS micro-machines, pharmaceutical fluorination (e.g., 5-fluorouracil)',
    hazard: 'Corrosive oxidizer'
  },

  // Organic Compounds, Fuels, Foods & Biomolecules
  {
    counts: { C: 1, H: 4 }, displayFormula: 'CH₄', name: 'Methane', iupac: 'Methane',
    category: 'Organic', bondType: 'Tetrahedral Covalent', state: 'Gas', meltC: -182.5, boilC: -161.5,
    equation: 'C + 2 H₂ → CH₄ (or Sabatier: CO₂ + 4 H₂ → CH₄ + 2 H₂O)',
    description: 'The simplest hydrocarbon and primary component of natural gas; forms vast liquid lakes on Saturn’s moon Titan.',
    uses: 'Home heating & electricity generation, next-gen methalox rocket fuel (SpaceX Starship), hydrogen feedstock',
    hazard: 'Flammable gas; potent greenhouse gas'
  },
  {
    counts: { C: 2, H: 6 }, displayFormula: 'C₂H₆', name: 'Ethane', iupac: 'Ethane',
    category: 'Organic', bondType: 'Nonpolar Covalent', state: 'Gas', meltC: -182.8, boilC: -88.6,
    equation: 'C₂H₄ + H₂ → C₂H₆',
    description: 'The second-simplest alkane, extracted from natural gas and cracked at scale into ethylene for plastics.',
    uses: 'Ethylene plastic feedstock, cryogenic refrigerant, fuel component',
    hazard: 'Extremely flammable gas'
  },
  {
    counts: { C: 2, H: 4 }, displayFormula: 'C₂H₄', name: 'Ethylene (Ethene)', iupac: 'Ethene',
    category: 'Organic', bondType: 'Double-Bond Covalent', state: 'Gas', meltC: -169.2, boilC: -103.7,
    equation: 'C₂H₆ → C₂H₄ + H₂ (steam cracking)',
    description: 'The world’s most produced organic compound and a natural plant hormone that triggers bananas and tomatoes to ripen.',
    uses: 'Polyethylene plastics, controlled commercial fruit ripening, antifreeze precursor',
    hazard: 'Flammable gas'
  },
  {
    counts: { C: 2, H: 2 }, displayFormula: 'C₂H₂', name: 'Acetylene (Ethyne)', iupac: 'Ethyne',
    category: 'Organic', bondType: 'Triple-Bond Covalent', state: 'Gas', meltC: -80.8, boilC: -84,
    equation: 'CaC₂ + 2 H₂O → C₂H₂ + Ca(OH)₂',
    description: 'A linear carbon-carbon triple-bonded gas that burns with oxygen at over 3,100 °C — hot enough to cut thick steel plates.',
    uses: 'Oxy-acetylene metal welding & cutting torches, chemical synthesis, classic carbide mining lamps',
    hazard: 'Extremely flammable and shock-sensitive under pressure'
  },
  {
    counts: { C: 3, H: 8 }, displayFormula: 'C₃H₈', name: 'Propane', iupac: 'Propane',
    category: 'Organic', bondType: 'Nonpolar Covalent', state: 'Gas (liquefied)', meltC: -187.7, boilC: -42.1,
    equation: 'Refined from natural gas & petroleum',
    description: 'A clean-burning three-carbon alkane easily liquefied under modest pressure for portable fuel tanks.',
    uses: 'Barbecue grills, portable camping stoves, rural home heating, forklift fuel, low-GWP refrigerant (R-290)',
    hazard: 'Flammable gas (heavier than air)'
  },
  {
    counts: { C: 4, H: 10 }, displayFormula: 'C₄H₁₀', name: 'Butane', iupac: 'Butane',
    category: 'Organic', bondType: 'Nonpolar Covalent', state: 'Gas (liquefied)', meltC: -138.3, boilC: -0.5,
    equation: 'Refined from natural gas & petroleum',
    description: 'Liquefies at room temperature under very slight pressure, making it ideal inside transparent pocket lighters.',
    uses: 'Pocket cigarette & utility lighters, culinary torches, portable camp stoves, synthetic rubber feedstock',
    hazard: 'Extremely flammable gas'
  },
  {
    counts: { C: 8, H: 18 }, displayFormula: 'C₈H₁₈', name: 'Octane', iupac: 'Octane',
    category: 'Organic', bondType: 'Nonpolar Covalent', state: 'Liquid', meltC: -56.8, boilC: 125.6,
    equation: 'Fractional distillation of crude oil',
    description: 'An eight-carbon hydrocarbon whose branched isomer (isooctane) defines the 100 mark on gasoline’s anti-knock octane rating scale.',
    uses: 'Automotive gasoline fuel component, industrial organic solvent',
    hazard: 'Flammable liquid; environmental pollutant'
  },
  {
    counts: { C: 6, H: 6 }, displayFormula: 'C₆H₆', name: 'Benzene', iupac: 'Benzene',
    category: 'Organic', bondType: 'Aromatic Covalent Ring', state: 'Liquid', meltC: 5.5, boilC: 80.1,
    equation: '3 C₂H₂ → C₆H₆ (catalytic trimerization)',
    description: 'The iconic six-carbon resonant aromatic ring whose delocalized π-electrons inspired Kekulé’s famous dream of a snake biting its tail.',
    uses: 'Precursor for polystyrene, nylon, epoxy resins, dyes, and pharmaceuticals',
    hazard: 'Flammable & known human carcinogen'
  },
  {
    counts: { C: 1, H: 4, O: 1 }, displayFormula: 'CH₃OH', name: 'Methanol (Wood Alcohol)', iupac: 'Methanol',
    category: 'Organic', bondType: 'Polar Covalent', state: 'Liquid', meltC: -97.6, boilC: 64.7,
    equation: 'CO + 2 H₂ → CH₃OH',
    description: 'The simplest alcohol — burns with a nearly invisible pale-blue flame and serves as a key clean chemical feedstock.',
    uses: 'Windshield washer fluid, biodiesel production, racing fuel, formaldehyde & acetic acid synthesis, direct methanol fuel cells',
    hazard: 'Flammable; acutely toxic (causes blindness if ingested)'
  },
  {
    counts: { C: 2, H: 6, O: 1 }, displayFormula: 'C₂H₅OH', name: 'Ethanol (Drinking Alcohol)', iupac: 'Ethanol',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Liquid', meltC: -114.1, boilC: 78.4,
    equation: 'C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂ (fermentation) or C₂H₄ + H₂O → C₂H₅OH',
    description: 'Produced naturally by yeast fermenting sugars; mixes freely with both water and oils. (Shares formula with isomer dimethyl ether.)',
    uses: 'Hand sanitizers & medical antiseptics, E10/E85 biofuel, beverages, perfume & vanilla extract solvent',
    hazard: 'Flammable liquid; intoxicating'
  },
  {
    counts: { C: 3, H: 8, O: 1 }, displayFormula: 'C₃H₇OH', name: 'Isopropyl Alcohol (Rubbing Alcohol)', iupac: 'Propan-2-ol',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Liquid', meltC: -89, boilC: 82.6,
    equation: 'C₃H₆ + H₂O → (CH₃)₂CHOH',
    description: 'A fast-evaporating alcohol that dissolves oils cleanly without leaving residue on electronics or skin.',
    uses: 'First-aid rubbing alcohol, electronics & optical lens cleaning, 3D-printer resin washing, hand sanitizer',
    hazard: 'Flammable; toxic if ingested'
  },
  {
    counts: { C: 2, H: 4, O: 2 }, displayFormula: 'CH₃COOH', name: 'Acetic Acid (Vinegar)', iupac: 'Acetic acid',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Liquid', meltC: 16.6, boilC: 117.9,
    equation: 'CH₃OH + CO → CH₃COOH (or ethanol oxidation)',
    description: 'Gives household vinegar (typically 5% acetic acid in water) its unmistakable tangy aroma and taste.',
    uses: 'Culinary vinegar & pickling, wood glue (PVA), PET plastic bottles, gentle descaling cleaner',
    hazard: 'Safe diluted in vinegar; corrosive when pure ("glacial")'
  },
  {
    counts: { C: 1, H: 2, O: 2 }, displayFormula: 'HCOOH', name: 'Formic Acid', iupac: 'Formic acid',
    category: 'Organic', bondType: 'Polar Covalent', state: 'Liquid', meltC: 8.4, boilC: 100.8,
    equation: 'CO + H₂O → HCOOH (via methyl formate)',
    description: 'The simplest carboxylic acid — named after Latin "formica" (ant) because ants and stinging nettles inject it as venom.',
    uses: 'Livestock silage preservative, leather tanning, rubber coagulation, promising liquid hydrogen fuel carrier',
    hazard: 'Corrosive liquid'
  },
  {
    counts: { C: 1, H: 2, O: 1 }, displayFormula: 'CH₂O', name: 'Formaldehyde', iupac: 'Methanal',
    category: 'Organic', bondType: 'Polar Covalent', state: 'Gas', meltC: -92, boilC: -19,
    equation: '2 CH₃OH + O₂ → 2 CH₂O + 2 H₂O',
    description: 'The simplest aldehyde, famously used in aqueous formalin solutions to preserve biological specimens.',
    uses: 'Plywood & particleboard resins, biological specimen preservation, disinfectants, vaccine inactivation',
    hazard: 'Toxic & carcinogenic vapor'
  },
  {
    counts: { C: 3, H: 6, O: 1 }, displayFormula: 'C₃H₆O', name: 'Acetone', iupac: 'Propan-2-one',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Liquid', meltC: -94.7, boilC: 56.1,
    equation: 'Cumene process (benzene + propene + O₂)',
    description: 'The simplest ketone — a volatile, sweet-smelling solvent produced in tiny amounts naturally in the human body.',
    uses: 'Nail polish remover, laboratory glassware rinsing, paint thinner, acrylic & epoxy plastic synthesis',
    hazard: 'Highly flammable liquid'
  },
  {
    counts: { C: 1, H: 4, N: 2, O: 1 }, displayFormula: 'CO(NH₂)₂', name: 'Urea', iupac: 'Carbamide',
    category: 'Biomolecule', bondType: 'Polar Covalent', state: 'Solid', meltC: 133, boilC: null,
    equation: '2 NH₃ + CO₂ → CO(NH₂)₂ + H₂O',
    description: 'The very first organic molecule synthesized from inorganic ingredients (Friedrich Wöhler, 1828), giving birth to modern organic chemistry.',
    uses: 'World’s #1 solid nitrogen fertilizer, diesel exhaust fluid (AdBlue/DEF), moisturizing skin creams',
    hazard: 'Non-toxic'
  },
  {
    counts: { C: 6, H: 12, O: 6 }, displayFormula: 'C₆H₁₂O₆', name: 'Glucose (Blood Sugar)', iupac: '(2R,3S,4R,5R)-2,3,4,5,6-Pentahydroxyhexanal',
    category: 'Biomolecule', bondType: 'Polar Covalent', state: 'Solid', meltC: 146, boilC: null,
    equation: '6 CO₂ + 6 H₂O + sunlight → C₆H₁₂O₆ + 6 O₂ (photosynthesis)',
    description: 'The primary energy currency of living cells, crafted by plants from sunlight, water, and air. (Shares formula with fructose and galactose.)',
    uses: 'Cellular ATP respiration, IV hospital dextrose drips, food sweetener, bioethanol fermentation',
    hazard: 'Non-toxic essential nutrient'
  },
  {
    counts: { C: 12, H: 22, O: 11 }, displayFormula: 'C₁₂H₂₂O₁₁', name: 'Sucrose (Table Sugar)', iupac: 'β-D-Fructofuranosyl α-D-glucopyranoside',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Solid', meltC: 186, boilC: null,
    equation: 'C₆H₁₂O₆ (glucose) + C₆H₁₂O₆ (fructose) → C₁₂H₂₂O₁₁ + H₂O',
    description: 'A sweet crystalline disaccharide extracted from sugarcane and sugar beets, caramelizing into golden flavor compounds when heated.',
    uses: 'Culinary sweetener, food preservation (jams), baking & fermentation',
    hazard: 'Non-toxic'
  },
  {
    counts: { C: 6, H: 8, O: 7 }, displayFormula: 'C₆H₈O₇', name: 'Citric Acid', iupac: '2-Hydroxypropane-1,2,3-tricarboxylic acid',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Solid', meltC: 156, boilC: 310,
    equation: 'Fermentation of sugars by Aspergillus niger',
    description: 'The zesty organic acid abundant in lemons and limes, and the namesake engine of the cellular Krebs (citric acid) cycle.',
    uses: 'Sour candies & beverage flavoring, bath bombs (with baking soda), eco-friendly coffee descaler, food preservative',
    hazard: 'Safe food acid; mild eye irritant'
  },
  {
    counts: { C: 6, H: 8, O: 6 }, displayFormula: 'C₆H₈O₆', name: 'Vitamin C (Ascorbic Acid)', iupac: '(5R)-[(1S)-1,2-Dihydroxyethyl]-3,4-dihydroxyfuran-2(5H)-one',
    category: 'Biomolecule', bondType: 'Polar Covalent', state: 'Solid', meltC: 190, boilC: null,
    equation: 'Biosynthesized in plants & most animals from glucose',
    description: 'A vital water-soluble antioxidant essential for collagen synthesis, immune defense, and preventing scurvy.',
    uses: 'Human nutrition & dietary supplements, food antioxidant (prevents apple browning), skincare serums',
    hazard: 'Non-toxic essential vitamin'
  },
  {
    counts: { C: 8, H: 10, N: 4, O: 2 }, displayFormula: 'C₈H₁₀N₄O₂', name: 'Caffeine', iupac: '1,3,7-Trimethylpurine-2,6-dione',
    category: 'Biomolecule', bondType: 'Covalent Alkaloid', state: 'Solid', meltC: 235, boilC: 178,
    equation: 'Naturally synthesized in coffee, tea & cacao plants',
    description: 'The world’s most widely consumed psychoactive molecule, keeping you alert by blocking adenosine sleep receptors in the brain.',
    uses: 'Coffee, tea, chocolate, energy beverages, migraine pain-relief adjuvants, premature-infant apnea treatment',
    hazard: 'Safe in moderate doses; toxic in extreme pure powder amounts'
  },
  {
    counts: { C: 9, H: 8, O: 4 }, displayFormula: 'C₉H₈O₄', name: 'Aspirin (Acetylsalicylic Acid)', iupac: '2-Acetoxybenzoic acid',
    category: 'Biomolecule', bondType: 'Covalent', state: 'Solid', meltC: 135, boilC: 140,
    equation: 'C₇H₆O₃ (salicylic acid) + C₄H₆O₃ → C₉H₈O₄ + CH₃COOH',
    description: 'Inspired by ancient willow bark remedies, aspirin inhibits prostaglandin synthesis to relieve pain, reduce fever, and prevent blood clots.',
    uses: 'Pain & fever relief, anti-inflammatory, low-dose cardiovascular heart-attack prevention',
    hazard: 'Medical drug; follow dosage guidance'
  },
  {
    counts: { C: 8, H: 9, N: 1, O: 2 }, displayFormula: 'C₈H₉NO₂', name: 'Acetaminophen (Paracetamol)', iupac: 'N-(4-Hydroxyphenyl)acetamide',
    category: 'Biomolecule', bondType: 'Covalent', state: 'Solid', meltC: 169, boilC: 420,
    equation: '4-Aminophenol + acetic anhydride → C₈H₉NO₂ + CH₃COOH',
    description: 'One of the world’s most widely used gentle fever reducers and pain relievers (known as Tylenol or Panadol).',
    uses: 'Headache, fever, and mild-to-moderate pain relief',
    hazard: 'Liver toxicity if overdosed'
  },
  {
    counts: { C: 2, H: 5, N: 1, O: 2 }, displayFormula: 'C₂H₅NO₂', name: 'Glycine', iupac: '2-Aminoacetic acid',
    category: 'Biomolecule', bondType: 'Zwitterionic Covalent', state: 'Solid', meltC: 233, boilC: null,
    equation: 'ClCH₂COOH + 2 NH₃ → H₂NCH₂COOH + NH₄Cl',
    description: 'The smallest of the 20 protein-building amino acids — even detected in comets and interstellar space!',
    uses: 'Collagen & protein biosynthesis, inhibitory neurotransmitter in the spinal cord, dietary supplements',
    hazard: 'Non-toxic'
  },
  {
    counts: { C: 3, H: 6, O: 3 }, displayFormula: 'C₃H₆O₃', name: 'Lactic Acid', iupac: '2-Hydroxypropanoic acid',
    category: 'Biomolecule', bondType: 'Polar Covalent', state: 'Solid / Syrup', meltC: 53, boilC: 122,
    equation: 'C₆H₁₂O₆ → 2 C₃H₆O₃ (anaerobic fermentation)',
    description: 'Produced in active muscles during intense sprints and by friendly bacteria turning milk into yogurt and cabbage into kimchi.',
    uses: 'Yogurt & sourdough fermentation, biodegradable PLA 3D-printing plastic, gentle skincare exfoliant',
    hazard: 'Safe food acid'
  },
  {
    counts: { C: 3, H: 8, O: 3 }, displayFormula: 'C₃H₈O₃', name: 'Glycerol (Glycerin)', iupac: 'Propane-1,2,3-triol',
    category: 'Everyday', bondType: 'Polar Covalent', state: 'Liquid', meltC: 17.8, boilC: 290,
    equation: 'Byproduct of soap saponification & biodiesel production',
    description: 'A sweet, syrupy, skin-friendly humectant alcohol that forms the structural backbone of all dietary fats and triglycerides.',
    uses: 'Moisturizing lotions & soaps, food humectant, pharmaceutical syrups, giant soap bubbles, cryoprotectant',
    hazard: 'Non-toxic'
  },
  {
    counts: { C: 1, H: 1, Cl: 3 }, displayFormula: 'CHCl₃', name: 'Chloroform', iupac: 'Trichloromethane',
    category: 'Organic', bondType: 'Polar Covalent', state: 'Liquid', meltC: -63.5, boilC: 61.2,
    equation: 'CH₄ + 3 Cl₂ → CHCl₃ + 3 HCl',
    description: 'A dense, sweet-smelling volatile liquid famous as a 19th-century surgical anesthetic and today as a chemistry solvent.',
    uses: 'PTFE (Teflon) refrigerant precursor, NMR deuterated solvent (CDCl₃), industrial organic extraction',
    hazard: 'Toxic anesthetic vapor; suspected carcinogen'
  },
  {
    counts: { C: 7, H: 5, N: 3, O: 6 }, displayFormula: 'C₇H₅N₃O₆', name: 'TNT (Trinitrotoluene)', iupac: '2-Methyl-1,3,5-trinitrobenzene',
    category: 'Industrial', bondType: 'Aromatic Covalent', state: 'Solid', meltC: 80.3, boilC: 240,
    equation: 'Nitration of toluene with HNO₃ / H₂SO₄',
    description: 'A pale yellow crystalline solid whose energy release (4.184 MJ/kg) defines the universal "ton of TNT" benchmark for asteroids and volcanoes.',
    uses: 'Controlled demolition & mining, scientific energy-yield reference standard',
    hazard: 'High explosive & toxic'
  },
  {
    counts: { C: 1, S: 2 }, displayFormula: 'CS₂', name: 'Carbon Disulfide', iupac: 'Methanedithione',
    category: 'Industrial', bondType: 'Nonpolar Covalent', state: 'Liquid', meltC: -111.5, boilC: 46.3,
    equation: 'CH₄ + 4 S → CS₂ + 2 H₂S',
    description: 'A volatile, high-refractive-index sulfur analog of CO₂ used to spin wood pulp into silky rayon fibers and cellophane.',
    uses: 'Viscose rayon textiles, cellophane film, rubber vulcanization chemicals',
    hazard: 'Extremely flammable (ignites on hot steam pipes) & neurotoxic'
  },
  {
    counts: { Ca: 1, C: 2 }, displayFormula: 'CaC₂', name: 'Calcium Carbide', iupac: 'Calcium acetylide',
    category: 'Industrial', bondType: 'Ionic (Acetylide)', state: 'Solid', meltC: 2160, boilC: 2300,
    equation: 'CaO + 3 C → CaC₂ + CO (electric arc furnace)',
    description: 'A grayish industrial rock that bubbles instantaneously into flammable acetylene gas the moment water touches it.',
    uses: 'On-demand acetylene generation, steel desulfurization, classic caving carbide lamps',
    hazard: 'Reacts vigorously with water to release flammable acetylene'
  },
  {
    counts: { Na: 1, N: 3 }, displayFormula: 'NaN₃', name: 'Sodium Azide', iupac: 'Sodium azide',
    category: 'Industrial', bondType: 'Ionic', state: 'Solid', meltC: 275, boilC: null,
    equation: '2 NaNH₂ + N₂O → NaN₃ + NaOH + NH₃',
    description: 'Decomposes in 30 milliseconds upon an electrical trigger to inflate automotive airbags with harmless nitrogen gas.',
    uses: 'Automotive safety airbags, laboratory antimicrobial preservative, chemical synthesis',
    hazard: 'Acutely toxic & shock-sensitive'
  },
  {
    counts: { Li: 1, Al: 1, H: 4 }, displayFormula: 'LiAlH₄', name: 'Lithium Aluminum Hydride (LAH)', iupac: 'Lithium tetrahydridoaluminate',
    category: 'Industrial', bondType: 'Ionic / Hydride', state: 'Solid', meltC: 150, boilC: null,
    equation: '4 LiH + AlCl₃ → LiAlH₄ + 3 LiCl',
    description: 'One of organic chemistry’s strongest reducing agents, capable of converting esters and carboxylic acids straight into alcohols.',
    uses: 'Pharmaceutical & fine-chemical organic synthesis, hydrogen storage research',
    hazard: 'Reacts violently/explosively with water'
  },
  {
    counts: { Na: 1, B: 1, H: 4 }, displayFormula: 'NaBH₄', name: 'Sodium Borohydride', iupac: 'Sodium tetrahydridoborate',
    category: 'Industrial', bondType: 'Ionic / Hydride', state: 'Solid', meltC: 400, boilC: 500,
    equation: '4 NaH + B(OCH₃)₃ → NaBH₄ + 3 NaOCH₃',
    description: 'A selective, much tamer sibling of LAH widely used in pharmaceutical manufacturing and paper bleaching.',
    uses: 'Pharmaceutical ketone/aldehyde reduction, wood pulp bleaching, portable hydrogen fuel generation',
    hazard: 'Releases flammable hydrogen gas with acids or moisture'
  },
  {
    counts: { B: 2, H: 6 }, displayFormula: 'B₂H₆', name: 'Diborane', iupac: 'Diborane(6)',
    category: 'Exotic', bondType: '3-Center 2-Electron Covalent', state: 'Gas', meltC: -165.5, boilC: -92.5,
    equation: '3 NaBH₄ + 4 BF₃ → 2 B₂H₆ + 3 NaBF₄',
    description: 'Famous in quantum chemistry for its unusual "banana bonds" where two electrons bridge three atoms simultaneously.',
    uses: 'p-type silicon microchip doping, hydroboration organic synthesis, experimental rocket fuel',
    hazard: 'Pyrophoric & toxic gas'
  },
  {
    counts: { Fe: 1, C: 5, O: 5 }, displayFormula: 'Fe(CO)₅', name: 'Iron Pentacarbonyl', iupac: 'Pentacarbonyliron',
    category: 'Exotic', bondType: 'Organometallic Coordination', state: 'Liquid', meltC: -20, boilC: 103,
    equation: 'Fe + 5 CO → Fe(CO)₅',
    description: 'A strange straw-colored liquid made of pure iron metal bound to five carbon monoxide molecules — evaporates like water!',
    uses: 'Ultra-pure carbonyl iron powder for RF inductor cores, magnetic fluids, catalysis',
    hazard: 'Highly toxic & flammable'
  },
  {
    counts: { Pt: 1, N: 2, H: 6, Cl: 2 }, displayFormula: 'Pt(NH₃)₂Cl₂', name: 'Cisplatin', iupac: 'cis-Diamminedichloroplatinum(II)',
    category: 'Biomolecule', bondType: 'Square Planar Coordination', state: 'Solid', meltC: 270, boilC: null,
    equation: 'K₂PtCl₄ + 2 NH₃ → cis-[Pt(NH₃)₂Cl₂] + 2 KCl',
    description: 'A landmark platinum-based chemotherapy drug that crosslinks cancer cell DNA and raised testicular cancer cure rates above 90%.',
    uses: 'Oncology chemotherapy for testicular, ovarian, bladder, and lung cancers',
    hazard: 'Potent cytotoxic pharmaceutical'
  },
  {
    counts: { C: 60 }, displayFormula: 'C₆₀', name: 'Buckminsterfullerene (Buckyball)', iupac: '(C₆₀-Ih)[5,6]fullerene',
    category: 'Exotic', bondType: 'Aromatic Carbon Cage', state: 'Solid', meltC: null, boilC: 527,
    equation: '60 C (graphite vaporization in He arc) → C₆₀',
    description: 'A hollow soccer-ball molecule of 60 carbon atoms arranged in 12 pentagons and 20 hexagons (1996 Nobel Prize in Chemistry).',
    uses: 'Organic solar cells, nanoscale lubricants, drug delivery research, quantum interferometry',
    hazard: 'Low acute toxicity'
  },
  {
    counts: { S: 8 }, displayFormula: 'S₈', name: 'Octasulfur (Elemental Sulfur Ring)', iupac: 'Cyclooctasulfur',
    category: 'Mineral', bondType: 'Covalent Crown Ring', state: 'Solid', meltC: 115.2, boilC: 444.6,
    equation: '8 S → S₈',
    description: 'The iconic puckered 8-atom crown ring that forms bright yellow volcanic sulfur crystals.',
    uses: 'Rubber vulcanization, sulfuric acid, black powder, agricultural fungicide',
    hazard: 'Flammable solid'
  },
  {
    counts: { P: 4 }, displayFormula: 'P₄', name: 'White Phosphorus (Tetraphosphorus)', iupac: 'Tetraphosphorus',
    category: 'Exotic', bondType: 'Strained Tetrahedral Covalent', state: 'Solid', meltC: 44.1, boilC: 280.5,
    equation: '4 P → P₄',
    description: 'Four phosphorus atoms locked into a sharply strained 60° tetrahedron, glowing eerily in moist air (chemiluminescence) and igniting spontaneously.',
    uses: 'Precursor to ultra-pure phosphoric acid and organophosphorus compounds',
    hazard: 'Pyrophoric & severely toxic'
  },

  // Classic Binary Salts, Halides & Alloys
  {
    counts: { Mg: 1, Cl: 2 }, displayFormula: 'MgCl₂', name: 'Magnesium Chloride', iupac: 'Magnesium dichloride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 714, boilC: 1412,
    equation: 'Mg + Cl₂ → MgCl₂',
    description: 'Extracted naturally from seawater and salt lakes; known as "nigari" in traditional Japanese tofu making.',
    uses: 'Magnesium metal production, traditional tofu coagulant, dust control, winter de-icing',
    hazard: 'Low toxicity'
  },
  {
    counts: { Al: 1, Cl: 3 }, displayFormula: 'AlCl₃', name: 'Aluminum Chloride', iupac: 'Aluminum trichloride',
    category: 'Industrial', bondType: 'Covalent / Ionic', state: 'Solid', meltC: 192.4, boilC: 180,
    equation: '2 Al + 3 Cl₂ → 2 AlCl₃',
    description: 'A potent Lewis acid catalyst that drives classic Friedel–Crafts reactions in organic chemistry.',
    uses: 'Petrochemical & pharmaceutical Friedel–Crafts catalysis, antiperspirants, synthetic rubber',
    hazard: 'Corrosive; reacts violently with water'
  },
  {
    counts: { Fe: 1, Cl: 3 }, displayFormula: 'FeCl₃', name: 'Iron(III) Chloride (Ferric Chloride)', iupac: 'Iron(III) chloride',
    category: 'Salt', bondType: 'Covalent / Ionic', state: 'Solid', meltC: 306, boilC: 315,
    equation: '2 Fe + 3 Cl₂ → 2 FeCl₃',
    description: 'A dark crystalline salt whose amber solution cleanly etches copper traces on DIY printed circuit boards.',
    uses: 'Wastewater sewage coagulation, PCB copper circuit etching, Damascus steel pattern etching',
    hazard: 'Corrosive; stains everything rust-orange'
  },
  {
    counts: { Na: 2, S: 1, O: 4 }, displayFormula: 'Na₂SO₄', name: 'Sodium Sulfate (Glauber’s Salt)', iupac: 'Sodium sulfate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 884, boilC: 1429,
    equation: '2 NaCl + H₂SO₄ → Na₂SO₄ + 2 HCl',
    description: 'A neutral white salt widely used in powdered laundry detergents and kraft paper pulping.',
    uses: 'Powdered detergents, kraft wood-pulping process, glass bubble fining, thermal heat storage',
    hazard: 'Non-toxic'
  },
  {
    counts: { Na: 2, S: 2, O: 3 }, displayFormula: 'Na₂S₂O₃', name: 'Sodium Thiosulfate ("Hypo")', iupac: 'Sodium thiosulfate',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 48.3, boilC: 100,
    equation: 'Na₂SO₃ + S → Na₂S₂O₃',
    description: 'Neutralizes chlorine instantaneously and dissolves unexposed silver halides to "fix" classic darkroom photographs.',
    uses: 'Aquarium water dechlorinator, cyanide poisoning antidote, film photography fixer, gold leaching',
    hazard: 'Low toxicity'
  },
  {
    counts: { K: 2, Cr: 2, O: 7 }, displayFormula: 'K₂Cr₂O₇', name: 'Potassium Dichromate', iupac: 'Potassium dichromate(VI)',
    category: 'Oxidizer', bondType: 'Ionic', state: 'Solid', meltC: 398, boilC: 500,
    equation: '2 K₂CrO₄ + H₂SO₄ → K₂Cr₂O₇ + K₂SO₄ + H₂O',
    description: 'Striking bright-orange crystals that turn green when oxidizing alcohol — the chemistry behind early breathalyzers.',
    uses: 'Analytical oxidation titrations, historical breathalyzers, wood staining, leather tanning',
    hazard: 'Toxic, corrosive, carcinogenic oxidizer'
  },
  {
    counts: { Mn: 1, O: 2 }, displayFormula: 'MnO₂', name: 'Manganese Dioxide (Pyrolusite)', iupac: 'Manganese(IV) oxide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 535, boilC: null,
    equation: 'Natural mineral pyrolusite / electrolytic oxidation',
    description: 'A jet-black mineral that rapidly catalyzes hydrogen peroxide into billowing oxygen foam and powers AA alkaline batteries.',
    uses: 'Alkaline & zinc-carbon battery cathodes, decolorizing green iron tint in glass, oxygen-generation catalyst',
    hazard: 'Harmful if inhaled or swallowed'
  },
  {
    counts: { Cr: 2, O: 3 }, displayFormula: 'Cr₂O₃', name: 'Chromium(III) Oxide (Chrome Green)', iupac: 'Dichromium trioxide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 2435, boilC: 4000,
    equation: '(NH₄)₂Cr₂O₇ → Cr₂O₃ + N₂ + 4 H₂O (chemical volcano)',
    description: 'An ultra-stable olive-green mineral famous as the pigment used in U.S. dollar-bill green ink and razor-stropping compound.',
    uses: 'Banknote green ink, knife & razor polishing compound, camouflage paint, refractory bricks',
    hazard: 'Low toxicity (Cr³⁺)'
  },
  {
    counts: { Pb: 1, O: 2 }, displayFormula: 'PbO₂', name: 'Lead Dioxide', iupac: 'Lead(IV) oxide',
    category: 'Industrial', bondType: 'Ionic / Conductive', state: 'Solid', meltC: 290, boilC: null,
    equation: 'Formed electrochemically on lead-acid battery anodes',
    description: 'A dark chocolate-brown electrically conductive oxide that serves as the positive plate inside every standard car starter battery.',
    uses: 'Automotive lead-acid batteries, industrial oxidation electrodes, safety match ignition',
    hazard: 'Toxic oxidizer'
  },
  {
    counts: { Sn: 1, O: 2 }, displayFormula: 'SnO₂', name: 'Tin(IV) Oxide (Cassiterite)', iupac: 'Tin(IV) oxide',
    category: 'Mineral', bondType: 'Ionic / Semiconductor', state: 'Solid', meltC: 1630, boilC: 1800,
    equation: 'Sn + O₂ → SnO₂',
    description: 'The principal ore of tin and a transparent electrical conductor when doped with indium (ITO) or fluorine (FTO).',
    uses: 'Touchscreens & solar glass (ITO/FTO), combustible gas sensors, white ceramic glazes, stone polishing',
    hazard: 'Low toxicity'
  },
  {
    counts: { Zn: 1, S: 1 }, displayFormula: 'ZnS', name: 'Zinc Sulfide (Sphalerite)', iupac: 'Zinc sulfide',
    category: 'Mineral', bondType: 'Covalent / Ionic', state: 'Solid', meltC: 1850, boilC: null,
    equation: 'Zn + S → ZnS',
    description: 'A classic phosphor that glows bright green or blue when excited by UV light, X-rays, or electron beams.',
    uses: 'Glow-in-the-dark pigments, infrared optical windows, white lithopone paint, scintillation radiation detectors',
    hazard: 'Low toxicity'
  },
  {
    counts: { Cd: 1, Te: 1 }, displayFormula: 'CdTe', name: 'Cadmium Telluride', iupac: 'Cadmium telluride',
    category: 'Semiconductor', bondType: 'Covalent Semiconductor', state: 'Solid', meltC: 1092, boilC: 1130,
    equation: 'Cd + Te → CdTe',
    description: 'Has a nearly ideal 1.45 eV direct bandgap for harvesting sunlight — powering some of the world’s largest utility solar farms.',
    uses: 'Thin-film utility-scale solar panels, X-ray & gamma-ray medical imaging detectors, infrared optics',
    hazard: 'Contains cadmium; sealed & recycled in modules'
  },
  {
    counts: { Bi: 2, Te: 3 }, displayFormula: 'Bi₂Te₃', name: 'Bismuth Telluride', iupac: 'Dibismuth tritelluride',
    category: 'Semiconductor', bondType: 'Narrow-Bandgap Semiconductor', state: 'Solid', meltC: 585, boilC: null,
    equation: '2 Bi + 3 Te → Bi₂Te₃',
    description: 'The premier room-temperature thermoelectric material (and topological insulator), turning heat directly into electricity or cooling without moving parts.',
    uses: 'Peltier solid-state mini-fridges & CPU coolers, wearable waste-heat power harvesters, laser diode temperature control',
    hazard: 'Low toxicity'
  },
  {
    counts: { Na: 1, Br: 1 }, displayFormula: 'NaBr', name: 'Sodium Bromide', iupac: 'Sodium bromide',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 747, boilC: 1390,
    equation: '2 Na + Br₂ → 2 NaBr',
    description: 'A crystalline white salt resembling table salt that releases bromine disinfectant in hot tubs.',
    uses: 'Hot-tub & spa water sanitation, dense oil-drilling brines, veterinary anti-seizure medicine',
    hazard: 'Low acute toxicity'
  },
  {
    counts: { Ca: 1, F: 2 }, displayFormula: 'CaF₂', name: 'Calcium Fluoride (Fluorite)', iupac: 'Calcium difluoride',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 1418, boilC: 2533,
    equation: 'Ca + F₂ → CaF₂',
    description: 'A stunning purple, green, or blue crystal that gave the phenomenon of "fluorescence" its name — and makes ultra-low-dispersion camera lenses.',
    uses: 'High-end apochromatic camera & telescope lenses, UV excimer lithography optics, hydrofluoric acid ore, steel flux',
    hazard: 'Non-toxic'
  },
  {
    counts: { Li: 1, F: 1 }, displayFormula: 'LiF', name: 'Lithium Fluoride', iupac: 'Lithium fluoride',
    category: 'Salt', bondType: 'Ionic', state: 'Solid', meltC: 845, boilC: 1676,
    equation: '2 Li + F₂ → 2 LiF',
    description: 'Transmits deeper into vacuum ultraviolet light than almost any other known crystal.',
    uses: 'Deep-UV space telescope optics, molten-salt nuclear reactor coolant (FLiBe), radiation dosimeters',
    hazard: 'Toxic if ingested'
  },
  {
    counts: { K: 1, Cl: 1, O: 3 }, displayFormula: 'KClO₃', name: 'Potassium Chlorate', iupac: 'Potassium chlorate',
    category: 'Oxidizer', bondType: 'Ionic', state: 'Solid', meltC: 356, boilC: 400,
    equation: '3 Cl₂ + 6 KOH → KClO₃ + 5 KCl + 3 H₂O',
    description: 'A vigorous oxygen-releasing salt famous for the dramatic "screaming gummy bear" chemistry demonstration.',
    uses: 'Safety match heads, aircraft emergency oxygen-generating candles, fireworks, laboratory oxygen source',
    hazard: 'Strong oxidizer; explosive mixtures with fuels'
  },
  {
    counts: { Cu: 3, Zn: 2 }, displayFormula: 'Cu₃Zn₂ (Brass)', name: 'Brass (Copper–Zinc Alloy)', iupac: 'Copper-zinc alloy',
    category: 'Alloy', bondType: 'Metallic Bond', state: 'Solid', meltC: 900, boilC: null,
    equation: 'Cu + Zn (molten alloying, ~60–70% Cu / 30–40% Zn)',
    description: 'A bright gold-toned acoustic alloy prized for low friction, workability, and rich musical resonance.',
    uses: 'Trumpets, trombones & saxophones, door locks & gears, plumbing fittings, cartridge casings',
    hazard: 'Non-toxic'
  },
  {
    counts: { Cu: 9, Sn: 1 }, displayFormula: 'Cu₉Sn (Bronze)', name: 'Bronze (Copper–Tin Alloy)', iupac: 'Copper-tin alloy',
    category: 'Alloy', bondType: 'Metallic Bond', state: 'Solid', meltC: 950, boilC: null,
    equation: '9 Cu + Sn (molten alloying, ~88–90% Cu / 10–12% Sn)',
    description: 'The civilization-shaping alloy that gave the Bronze Age its name — harder than pure copper and resistant to saltwater corrosion.',
    uses: 'Ship propellers & marine bearings, cathedral bells & cymbals, cast sculptures, Olympic bronze medals',
    hazard: 'Non-toxic'
  },
  {
    counts: { Ni: 1, Ti: 1 }, displayFormula: 'NiTi (Nitinol)', name: 'Nitinol (Shape-Memory Alloy)', iupac: 'Nickel titanium',
    category: 'Alloy', bondType: 'Intermetallic Bond', state: 'Solid', meltC: 1310, boilC: null,
    equation: 'Ni + Ti (vacuum arc melting)',
    description: 'An extraordinary superelastic shape-memory metal that can be bent into knots and snaps right back to its original shape when warmed.',
    uses: 'Self-expanding cardiovascular stents, orthodontic braces wires, flexible eyeglass frames, NASA Mars rover tires',
    hazard: 'Biocompatible (nickel sensitivity rare)'
  },
  {
    counts: { Nd: 2, Fe: 14, B: 1 }, displayFormula: 'Nd₂Fe₁₄B', name: 'Neodymium Magnet Alloy', iupac: 'Dineodymium tetradecairon boride',
    category: 'Alloy', bondType: 'Intermetallic Crystal', state: 'Solid', meltC: 1185, boilC: null,
    equation: '2 Nd + 14 Fe + B → Nd₂Fe₁₄B (sintered)',
    description: 'The strongest permanent magnet material ever commercialized, lifting over 1,000 times its own weight.',
    uses: 'Electric vehicle traction motors, offshore wind turbines, earbuds & speakers, MRI & hard-drive actuators',
    hazard: 'Strong pinch hazard; swallow danger for small magnets'
  },
  {
    counts: { Y: 1, Ba: 2, Cu: 3, O: 7 }, displayFormula: 'YBa₂Cu₃O₇', name: 'YBCO High-Temperature Superconductor', iupac: 'Yttrium barium copper oxide',
    category: 'Exotic', bondType: 'Layered Perovskite Ceramic', state: 'Solid', meltC: 1015, boilC: null,
    equation: '½ Y₂O₃ + 2 BaCO₃ + 3 CuO + O₂ → YBa₂Cu₃O₇',
    description: 'The famous ceramic superconductor that loses 100% of electrical resistance above 77 K — letting magnets levitate in liquid nitrogen!',
    uses: 'Compact fusion reactor magnets (SPARC), superconducting power cables, maglev & quantum levitation demos',
    hazard: 'Contains barium; avoid powder inhalation'
  },
  {
    counts: { C: 1, Cl: 4 }, displayFormula: 'CCl₄', name: 'Carbon Tetrachloride', iupac: 'Tetrachloromethane',
    category: 'Organic', bondType: 'Nonpolar Tetrahedral Covalent', state: 'Liquid', meltC: -22.9, boilC: 76.7,
    equation: 'CH₄ + 4 Cl₂ → CCl₄ + 4 HCl',
    description: 'A perfectly symmetric, dense nonpolar solvent once used in lava lamps and fire extinguishers before its ozone-depleting effects were discovered.',
    uses: 'Historically fire extinguishers & dry cleaning; now strictly limited to specialty chemical feedstock & physics neutrino detectors',
    hazard: 'Toxic to liver/kidneys & ozone-depleting'
  },
  {
    counts: { C: 2, F: 4 }, displayFormula: 'C₂F₄', name: 'Tetrafluoroethylene (Teflon Monomer)', iupac: '1,1,2,2-Tetrafluoroethene',
    category: 'Industrial', bondType: 'Covalent', state: 'Gas', meltC: -142.5, boilC: -76.3,
    equation: '2 CHClF₂ → C₂F₄ + 2 HCl',
    description: 'Polymerizes into PTFE (Teflon), whose ultra-strong carbon–fluorine bonds create one of the slipperiest, most inert materials on Earth.',
    uses: 'Precursor to non-stick cookware coatings (PTFE), waterproof Gore-Tex membranes, chemical pipe seals',
    hazard: 'Flammable; can polymerize explosively'
  },
  {
    counts: { N: 1, Cl: 3 }, displayFormula: 'NCl₃', name: 'Nitrogen Trichloride', iupac: 'Trichloroamine',
    category: 'Exotic', bondType: 'Pyramidal Covalent', state: 'Liquid', meltC: -40, boilC: 71,
    equation: 'NH₃ + 3 Cl₂ → NCl₃ + 3 HCl',
    description: 'A yellow oily liquid responsible in trace amounts for the sharp "chlorine smell" of poorly ventilated indoor swimming pools.',
    uses: 'Trace byproduct in swimming pool chlorination (no commercial use due to extreme instability)',
    hazard: 'Extremely shock-sensitive explosive & eye irritant'
  },
  {
    counts: { P: 4, O: 10 }, displayFormula: 'P₄O₁₀', name: 'Phosphorus Pentoxide', iupac: 'Tetraphosphorus decaoxide',
    category: 'Industrial', bondType: 'Cage Covalent', state: 'Solid', meltC: 340, boilC: 360,
    equation: 'P₄ + 5 O₂ → P₄O₁₀',
    description: 'A snow-white powder with an almost unrivaled thirst for water — so fierce it can strip H₂O molecules right out of nitric acid or sugar.',
    uses: 'Ultra-powerful laboratory drying desiccant, phosphoric acid manufacture, organic dehydration',
    hazard: 'Corrosive; reacts violently with water'
  },
  {
    counts: { Si: 3, N: 4 }, displayFormula: 'Si₃N₄', name: 'Silicon Nitride', iupac: 'Trisilicon tetranitride',
    category: 'Industrial', bondType: 'Covalent Ceramic', state: 'Solid', meltC: 1900, boilC: null,
    equation: '3 Si + 2 N₂ → Si₃N₄ (1300–1400 °C)',
    description: 'A lightweight, thermal-shock-proof technical ceramic tough enough for Space Shuttle engine bearings and spinal implants.',
    uses: 'High-speed ceramic ball bearings, turbocharger rotors, rocket igniters, medical spinal implants, chip passivation',
    hazard: 'Non-toxic'
  },
  {
    counts: { Au: 1, Cl: 3 }, displayFormula: 'AuCl₃', name: 'Gold(III) Chloride', iupac: 'Gold trichloride',
    category: 'Salt', bondType: 'Covalent Dimer', state: 'Solid', meltC: 254, boilC: null,
    equation: '2 Au + 3 Cl₂ → 2 AuCl₃',
    description: 'A deep ruby-red crystalline salt produced when gold dissolves in chlorine or aqua regia; forms deep purple colloidal gold nanoparticles.',
    uses: 'Gold nanoparticle synthesis, homogeneous organic catalysis, gold plating & photography toning',
    hazard: 'Corrosive; stains skin purple-brown'
  },
  {
    counts: { H: 1, Br: 1 }, displayFormula: 'HBr', name: 'Hydrobromic Acid (Hydrogen Bromide)', iupac: 'Bromane',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Gas / Aqueous', meltC: -86.9, boilC: -66.8,
    equation: 'H₂ + Br₂ → 2 HBr',
    description: 'A fuming acid even stronger than hydrochloric acid, widely used to synthesize brominated pharmaceuticals and flame retardants.',
    uses: 'Inorganic bromide salts, alkyl bromide synthesis, catalytic alkylation',
    hazard: 'Severely corrosive strong acid'
  },
  {
    counts: { H: 1, I: 1 }, displayFormula: 'HI', name: 'Hydroiodic Acid (Hydrogen Iodide)', iupac: 'Iodane',
    category: 'Acid', bondType: 'Polar Covalent', state: 'Gas / Aqueous', meltC: -50.8, boilC: -35.4,
    equation: 'H₂ + I₂ ⇌ 2 HI',
    description: 'The strongest of the common hydrohalic acids, acting as both a potent acid and a vigorous reducing agent.',
    uses: 'Acetic acid industrial catalyst, organic reduction reactions, solar-thermochemical hydrogen splitting (S–I cycle)',
    hazard: 'Severely corrosive'
  },
  {
    counts: { Na: 2, O: 2 }, displayFormula: 'Na₂O₂', name: 'Sodium Peroxide', iupac: 'Disodium peroxide',
    category: 'Oxidizer', bondType: 'Ionic', state: 'Solid', meltC: 460, boilC: 657,
    equation: '2 Na + O₂ → Na₂O₂',
    description: 'Absorbs exhaled carbon dioxide while simultaneously generating fresh breathable oxygen gas!',
    uses: 'Submarine & diving rebreather oxygen regeneration, wood pulp bleaching, mineral analysis',
    hazard: 'Violent oxidizer; reacts strongly with water'
  },
  {
    counts: { K: 1, O: 2 }, displayFormula: 'KO₂', name: 'Potassium Superoxide', iupac: 'Potassium dioxide(1−)',
    category: 'Oxidizer', bondType: 'Ionic Superoxide', state: 'Solid', meltC: 560, boilC: null,
    equation: 'K + O₂ → KO₂',
    description: 'A yellow oxygen-rich solid used aboard Russian Soyuz spacecraft and mines rescue packs to turn exhaled CO₂ back into O₂.',
    uses: 'Spacecraft & submarine air-regeneration scrubbers, firefighter rebreathers',
    hazard: 'Strong oxidizer; reacts violently with water and organics'
  },
  {
    counts: { B: 4, C: 1 }, displayFormula: 'B₄C', name: 'Boron Carbide ("Black Diamond")', iupac: 'Tetraboron carbide',
    category: 'Industrial', bondType: 'Covalent Network', state: 'Solid', meltC: 2763, boilC: 3500,
    equation: '2 B₂O₃ + 7 C → B₄C + 6 CO',
    description: 'One of the hardest known substances on Earth (just below diamond and cubic BN) yet lighter than aluminum.',
    uses: 'Lightweight ceramic ballistic armor plates, nuclear reactor control rods, high-pressure waterjet nozzles',
    hazard: 'Inert solid'
  },
  {
    counts: { Fe: 1, S: 1 }, displayFormula: 'FeS', name: 'Iron(II) Sulfide', iupac: 'Iron(II) sulfide',
    category: 'Mineral', bondType: 'Ionic', state: 'Solid', meltC: 1194, boilC: null,
    equation: 'Fe + S → FeS',
    description: 'A classic chemistry demonstration: heating magnetic iron filings with yellow sulfur creates a non-magnetic black compound.',
    uses: 'Laboratory hydrogen sulfide generation, steel metallurgy, origin-of-life hydrothermal vent research',
    hazard: 'Reacts with acids to release toxic H₂S'
  },
  {
    counts: { Ag: 2, S: 1 }, displayFormula: 'Ag₂S', name: 'Silver Sulfide (Silver Tarnish)', iupac: 'Disilver sulfide',
    category: 'Mineral', bondType: 'Covalent / Ionic', state: 'Solid', meltC: 836, boilC: null,
    equation: '2 Ag + H₂S + ½ O₂ → Ag₂S + H₂O',
    description: 'The dark black patina that slowly tarnishes sterling silverware when exposed to trace sulfur compounds in air or eggs.',
    uses: 'Natural silver ore (acanthite), infrared photosensors, flexible inorganic semiconductor research',
    hazard: 'Non-toxic'
  },
  {
    counts: { Na: 1, H: 1 }, displayFormula: 'NaH', name: 'Sodium Hydride', iupac: 'Sodium hydride',
    category: 'Base', bondType: 'Ionic Hydride', state: 'Solid', meltC: 425, boilC: null,
    equation: '2 Na + H₂ → 2 NaH',
    description: 'Contains negatively charged hydride (H⁻) ions — acting as an ultra-strong superbase that fizzes vigorously into H₂ gas in water.',
    uses: 'Organic synthesis deprotonation, solvent drying, hydrogen fuel storage research',
    hazard: 'Reacts violently with water; flammable'
  },
  {
    counts: { Li: 1, H: 1 }, displayFormula: 'LiH', name: 'Lithium Hydride', iupac: 'Lithium hydride',
    category: 'Industrial', bondType: 'Ionic Hydride', state: 'Solid', meltC: 688.7, boilC: 950,
    equation: '2 Li + H₂ → 2 LiH',
    description: 'The lightest ionic compound in chemistry, storing an extraordinary weight percentage of hydrogen gas.',
    uses: 'Compact hydrogen generator, nuclear neutron shielding, precursor to LiAlH₄',
    hazard: 'Reacts violently with moisture'
  },
  {
    counts: { P: 1, Cl: 3 }, displayFormula: 'PCl₃', name: 'Phosphorus Trichloride', iupac: 'Trichlorophosphane',
    category: 'Industrial', bondType: 'Trigonal Pyramidal Covalent', state: 'Liquid', meltC: -93.6, boilC: 76.1,
    equation: 'P₄ + 6 Cl₂ → 4 PCl₃',
    description: 'A fuming colorless liquid that serves as a major gateway to agricultural herbicides, plasticizers, and flame retardants.',
    uses: 'Organophosphorus synthesis, flame retardants, water-treatment phosphonates, herbicide precursor',
    hazard: 'Highly toxic & reacts violently with water'
  },
  {
    counts: { Ti: 1, Cl: 4 }, displayFormula: 'TiCl₄', name: 'Titanium Tetrachloride ("Tickle")', iupac: 'Tetrachlorotitanium',
    category: 'Industrial', bondType: 'Tetrahedral Covalent', state: 'Liquid', meltC: -24.1, boilC: 136.4,
    equation: 'TiO₂ + 2 Cl₂ + 2 C → TiCl₄ + 2 CO',
    description: 'A dense fuming liquid that instantly turns into billowing clouds of white titanium dioxide smoke on contact with humid air.',
    uses: 'Kroll process for pure titanium metal, Ziegler–Natta plastic catalysis, iridescent glass coatings, smoke screens',
    hazard: 'Corrosive; releases HCl fumes in air'
  }
];

// Build fast lookup index by canonical Hill formula
export const COMPOUND_BY_KEY = new Map();
for (const c of COMPOUNDS) {
  const key = toHillKey(c.counts);
  c.key = key;
  c.molarMass = calculateMolarMass(c.counts);
  if (!COMPOUND_BY_KEY.has(key)) {
    COMPOUND_BY_KEY.set(key, []);
  }
  COMPOUND_BY_KEY.get(key).push(c);
}

export function findLocalCompounds(counts) {
  const key = toHillKey(counts);
  if (!key) return { exact: [], multiple: null, partialMatches: [] };

  const exact = COMPOUND_BY_KEY.get(key) || [];

  // Check if user entered a stoichiometric multiple (e.g. 4H + 2O = 2 × H2O)
  let multiple = null;
  if (exact.length === 0) {
    const { factor, reduced } = reduceCounts(counts);
    if (factor > 1) {
      const reducedKey = toHillKey(reduced);
      const reducedHits = COMPOUND_BY_KEY.get(reducedKey);
      if (reducedHits && reducedHits.length > 0) {
        multiple = { factor, compounds: reducedHits };
      }
    }
  }

  // Find related real compounds that use the exact same set of elements (different ratios)
  // or contain all selected elements
  const selectedSyms = Object.keys(counts).filter(s => counts[s] > 0);
  const sameElementSet = COMPOUNDS.filter(c => {
    const cSyms = Object.keys(c.counts);
    return cSyms.length === selectedSyms.length && selectedSyms.every(s => c.counts[s] > 0) && c.key !== key;
  });

  const containingAll = sameElementSet.length > 0
    ? sameElementSet
    : COMPOUNDS.filter(c => selectedSyms.every(s => c.counts[s] > 0) && c.key !== key).slice(0, 8);

  return {
    key,
    exact,
    multiple,
    sameElementSet,
    partialMatches: containingAll.slice(0, 8)
  };
}

export function getCompoundsForElement(symbol) {
  return COMPOUNDS.filter(c => c.counts[symbol] > 0);
}

// Explain chemical feasibility when no exact compound is found
export function analyzeChemistryFeedback(counts) {
  const syms = Object.keys(counts).filter(s => counts[s] > 0);
  if (syms.length === 0) return '';

  const elements = syms.map(s => ELEMENT_BY_SYMBOL[s]).filter(Boolean);
  const noble = elements.filter(e => e.category === 'noble-gas');
  if (noble.length > 0) {
    const names = noble.map(e => e.name).join(', ');
    if (noble.some(e => ['He', 'Ne', 'Ar'].includes(e.symbol))) {
      return `${names} ${noble.length > 1 ? 'have' : 'has a'} completely filled valence electron shell, making ${noble.length > 1 ? 'them' : 'it'} chemically inert under normal conditions. Only heavy noble gases like Xenon and Krypton form stable fluorides (such as XeF₂ or XeF₄).`;
    }
    return `${names} is a noble gas with a full outer shell — it only forms compounds under extreme conditions with strongly electronegative elements like Fluorine or Oxygen (try Xe + 4 F → XeF₄).`;
  }

  if (elements.length >= 2 && elements.every(e => e.metalGroup === 'metal')) {
    return `Combining metallic elements (${elements.map(e => e.name).join(' + ')}) typically creates a metallic alloy or intermetallic solid solution rather than a discrete covalent molecule (for example, Copper + Zinc forms Brass, and Nickel + Titanium forms Nitinol).`;
  }

  if (elements.length === 1) {
    const el = elements[0];
    return `A single element (${el.name}) can form pure elemental allotropes (like O₂, O₃, H₂, N₂, P₄, S₈, or C₆₀). Try adding a second element — like Oxygen, Hydrogen, Chlorine, or Carbon — or search PubChem online!`;
  }

  return `No exact match for ${formatFormulaFromCounts(counts)} in our local catalog. Adjust atom ratios to balance valence oxidation states, explore suggested compounds below, or search the live NIH PubChem database online!`;
}

// Live Internet Lookup via NIH PubChem PUG REST API (CORS-enabled, no API key required)
const pubchemCache = new Map();

export async function searchPubChemByFormula(counts) {
  const formula = toHillKey(counts);
  if (!formula) return { status: 'empty', formula: '', results: [] };
  if (pubchemCache.has(formula)) return pubchemCache.get(formula);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);

  try {
    const cidUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/fastformula/${encodeURIComponent(formula)}/cids/JSON?MaxRecords=6`;
    const cidRes = await fetch(cidUrl, { signal: controller.signal });

    if (cidRes.status === 404) {
      const emptyResult = { status: 'not_found', formula, results: [] };
      pubchemCache.set(formula, emptyResult);
      return emptyResult;
    }
    if (!cidRes.ok) {
      throw new Error(`PubChem responded with HTTP ${cidRes.status}`);
    }

    const cidData = await cidRes.json();
    const cids = cidData?.IdentifierList?.CID?.slice(0, 6) || [];
    if (cids.length === 0) {
      const emptyResult = { status: 'not_found', formula, results: [] };
      pubchemCache.set(formula, emptyResult);
      return emptyResult;
    }

    const propUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cids.join(',')}/property/Title,IUPACName,MolecularFormula,MolecularWeight,CanonicalSMILES/JSON`;
    const propRes = await fetch(propUrl, { signal: controller.signal });
    if (!propRes.ok) throw new Error(`PubChem properties HTTP ${propRes.status}`);
    const propData = await propRes.json();
    const props = propData?.PropertyTable?.Properties || [];

    // Fetch brief description for the top compound
    let topDesc = '';
    try {
      const descUrl = `https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid/${cids[0]}/description/JSON`;
      const descRes = await fetch(descUrl, { signal: controller.signal });
      if (descRes.ok) {
        const descJson = await descRes.json();
        const infos = descJson?.InformationList?.Information || [];
        const withDesc = infos.find(i => i.Description && i.Description.length > 25);
        if (withDesc) topDesc = withDesc.Description;
      }
    } catch {
      // Optional description failure is harmless
    }

    const results = props.map((p, idx) => ({
      cid: p.CID,
      title: p.Title || p.IUPACName || formula,
      iupac: p.IUPACName || '—',
      formula: p.MolecularFormula || formula,
      displayFormula: toSubscript(p.MolecularFormula || formula),
      molecularWeight: p.MolecularWeight ? Number(p.MolecularWeight).toFixed(3) : null,
      smiles: p.CanonicalSMILES || '',
      description: idx === 0 ? topDesc : '',
      url: `https://pubchem.ncbi.nlm.nih.gov/compound/${p.CID}`
    }));

    const finalResult = { status: 'ok', formula, results };
    pubchemCache.set(formula, finalResult);
    return finalResult;
  } catch (err) {
    return {
      status: 'error',
      formula,
      error: err.name === 'AbortError' ? 'PubChem lookup timed out' : err.message,
      results: []
    };
  } finally {
    clearTimeout(timeout);
  }
}
