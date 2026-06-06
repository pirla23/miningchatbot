import { MineralInfo } from "./types";

export const mineralCatalog: MineralInfo[] = [
  {
    name: "Hematite",
    formula: "Fe2O3",
    system: "Trigonal",
    rarity: "Common",
    marketPrice: "$116 / Dry Ton",
    safetyCheck: "Ensure fine-dust masks are worn during crushing to prevent silicosis-like mineral irritation.",
    description: "The primary mineral source for world structural steel fabrication. Heavy, dense iron-oxide with a metallic dark gray, red-streak physical profile.",
    colorHex: "#e11d48" // Rose red accent
  },
  {
    name: "Magnetite",
    formula: "Fe3O4",
    system: "Isometric (Octahedral)",
    rarity: "Common",
    marketPrice: "$138 / Dry Ton",
    safetyCheck: "Highly ferromagnetic. Keep electrical equipment and compass sensors calibrated away from conveyor belts.",
    description: "Highly magnetic black-metallic ore possessing the maximum native elemental iron content (72.4%). Fundamental for steel-slabs and high-induction coils.",
    colorHex: "#ca8a04" // Mining Gold
  },
  {
    name: "Chalcopyrite",
    formula: "CuFeS2",
    system: "Tetragonal",
    rarity: "Moderate",
    marketPrice: "$8,950 / Ton",
    safetyCheck: "Leaching reactions can generate acidic sulfur residues. Verify tailing-pond concrete linings quarterly.",
    description: "The principal copper sulfide ore of brilliant brassy-gold color. High electrical heat-conduction material.",
    colorHex: "#06b6d4" // Glowing cyan
  },
  {
    name: "Bauxite",
    formula: "Al(OH)3 mixture",
    system: "Amorphous",
    rarity: "Common",
    marketPrice: "$48 / Ton",
    safetyCheck: "Highly slippery surface properties. Maintain tire traction chains on bauxite pit haul-trucks.",
    description: "The unique source compound used to refine metallic aluminium. Reddish earthy rock, rich in gibbsite and boehmite hydrates.",
    colorHex: "#ea580c" // Lava orange
  },
  {
    name: "Sphalerite",
    formula: "ZnS",
    system: "Isometric",
    rarity: "Moderate",
    marketPrice: "$2,850 / Ton",
    safetyCheck: "Contains volatile trace cadmium elements. Smelter vapors must undergo heavy catalytic filters.",
    description: "The gold-brown crystalline zinc sulfide mineral. Highly isometric cleavage, vital for galvanic plate layers and battery cells.",
    colorHex: "#059669" // Emerald green
  },
  {
    name: "Realgar",
    formula: "As4S4",
    system: "Monoclinic",
    rarity: "Rare Accent",
    marketPrice: "$750 / Kg (Pure spec)",
    safetyCheck: "CRITICAL: Highly toxic arsenic mineral. Avoid inhalation during blasting. Double mask and water spraying are mandatory.",
    description: "A striking, toxic bright-ruby red arsenic-sulfide ore. Decomposes slowly into orange-yellow dust when exposed directly to shaft lamps.",
    colorHex: "#b91c1c" // Toxic deep red
  },
  {
    name: "Pitchblende",
    formula: "UO2",
    system: "Isometric",
    rarity: "Ultra Rare",
    marketPrice: "$110 / Lb (Raw oxide)",
    safetyCheck: "BIO-HAZARD: Highly radioactive uranium ore. Ventilation must run exhaust at maximum cubic feet. Crews must wear dosimeters and lead-lined vests.",
    description: "Dull black, highly dense radioactive mineral also known as Uraninite. Highly prized for heavy energy reactors and fission compliance audits.",
    colorHex: "#a21caf" // Magenta purple glow
  }
];

export const safetyQuests = [
  "Check Mines Act regulations on shaft water leakage",
  "Calculate stone dust requirements for conveyor corridor safety",
  "Verify safety rules for underground worker blast spacing",
  "Generate warning template for methane level exceedance (1.2%)"
];
