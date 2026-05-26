import { db, themesTable } from "@formcraft/db";

const THEMES = [
  // --- Anime ---
  {
    name: "Neon Anime",
    slug: "neon-anime",
    description: "Purple/pink gradients inspired by anime aesthetics",
    primaryColor: "#c026d3",
    backgroundColor: "#1a0a2e",
    textColor: "#f0abfc",
    accentColor: "#e879f9",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Anime",
  },
  {
    name: "Studio Ghibli",
    slug: "studio-ghibli",
    description: "Soft pastels inspired by Miyazaki's worlds",
    primaryColor: "#65a30d",
    backgroundColor: "#fefce8",
    textColor: "#365314",
    accentColor: "#84cc16",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Anime",
  },

  // --- Movies ---
  {
    name: "Matrix Terminal",
    slug: "matrix-terminal",
    description: "Neon green on black — the digital rain aesthetic",
    primaryColor: "#00ff41",
    backgroundColor: "#0d0d0d",
    textColor: "#00ff41",
    accentColor: "#39ff14",
    fontFamily: "'Courier New', monospace",
    isBuiltIn: true,
    category: "Movies",
  },
  {
    name: "Hogwarts Legacy",
    slug: "hogwarts-legacy",
    description: "Dark burgundy and gold — wizarding world vibes",
    primaryColor: "#b91c1c",
    backgroundColor: "#1a0a0a",
    textColor: "#fbbf24",
    accentColor: "#d4a017",
    fontFamily: "Georgia, serif",
    isBuiltIn: true,
    category: "Movies",
  },
  {
    name: "Dune Desert",
    slug: "dune-desert",
    description: "Sand and rust orange — Arrakis aesthetic",
    primaryColor: "#c2410c",
    backgroundColor: "#fef3c7",
    textColor: "#451a03",
    accentColor: "#ea580c",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Movies",
  },

  // --- Games ---
  {
    name: "Cyberpunk 2077",
    slug: "cyberpunk-2077",
    description: "Yellow on dark blue — Night City neon",
    primaryColor: "#fde047",
    backgroundColor: "#172554",
    textColor: "#fef08a",
    accentColor: "#facc15",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Games",
  },
  {
    name: "Dark Souls",
    slug: "dark-souls",
    description: "Grey and ember orange — prepare to die",
    primaryColor: "#ea580c",
    backgroundColor: "#1c1917",
    textColor: "#d6d3d1",
    accentColor: "#f97316",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Games",
  },
  {
    name: "Retro Arcade",
    slug: "retro-arcade",
    description: "Pixel neon on black — 80s arcade nostalgia",
    primaryColor: "#ec4899",
    backgroundColor: "#0a0a0a",
    textColor: "#22d3ee",
    accentColor: "#a855f7",
    fontFamily: "'Press Start 2P', monospace",
    isBuiltIn: true,
    category: "Games",
  },

  // --- Tech ---
  {
    name: "Notion Dark",
    slug: "notion-dark",
    description: "Off-white on near-black — clean productivity",
    primaryColor: "#e5e5e5",
    backgroundColor: "#191919",
    textColor: "#e5e5e5",
    accentColor: "#a3a3a3",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Tech",
  },
  {
    name: "Apple Minimalist",
    slug: "apple-minimalist",
    description: "Pure white + SF Pro — Cupertino clean",
    primaryColor: "#007aff",
    backgroundColor: "#ffffff",
    textColor: "#1d1d1f",
    accentColor: "#0a84ff",
    fontFamily: "-apple-system, 'SF Pro Display', Inter",
    isBuiltIn: true,
    category: "Tech",
  },

  // --- OS ---
  {
    name: "Ubuntu Aubergine",
    slug: "ubuntu-aubergine",
    description: "Canonical purple — open source spirit",
    primaryColor: "#e95420",
    backgroundColor: "#2c001e",
    textColor: "#ffffff",
    accentColor: "#77216f",
    fontFamily: "'Ubuntu', Inter",
    isBuiltIn: true,
    category: "OS",
  },
  {
    name: "Windows XP Nostalgia",
    slug: "windows-xp-nostalgia",
    description: "Classic blue/teal — Bliss wallpaper era",
    primaryColor: "#0078d4",
    backgroundColor: "#3a6ea5",
    textColor: "#ffffff",
    accentColor: "#00bcf2",
    fontFamily: "'Segoe UI', Tahoma, Inter",
    isBuiltIn: true,
    category: "OS",
  },

  // --- Communities / Startups / Events ---
  {
    name: "Hacker News",
    slug: "hacker-news",
    description: "Orange on white — startup community vibes",
    primaryColor: "#ff6600",
    backgroundColor: "#f6f6ef",
    textColor: "#000000",
    accentColor: "#ff6600",
    fontFamily: "Verdana, Geneva, sans-serif",
    isBuiltIn: true,
    category: "Communities",
  },
  {
    name: "DEF CON",
    slug: "def-con",
    description: "Red/black terminal — hacker conference aesthetic",
    primaryColor: "#ef4444",
    backgroundColor: "#0a0a0a",
    textColor: "#22c55e",
    accentColor: "#dc2626",
    fontFamily: "'Courier New', monospace",
    isBuiltIn: true,
    category: "Events",
  },
  {
    name: "Y Combinator",
    slug: "y-combinator",
    description: "Orange + black — startup accelerator style",
    primaryColor: "#f97316",
    backgroundColor: "#ffffff",
    textColor: "#171717",
    accentColor: "#fb923c",
    fontFamily: "Inter",
    isBuiltIn: true,
    category: "Startups",
  },
];

export async function seedThemes() {
  console.log("🎨 Seeding themes...");
  for (const theme of THEMES) {
    await db
      .insert(themesTable)
      .values(theme)
      .onConflictDoUpdate({
        target: themesTable.slug,
        set: {
          name: theme.name,
          description: theme.description,
          primaryColor: theme.primaryColor,
          backgroundColor: theme.backgroundColor,
          textColor: theme.textColor,
          accentColor: theme.accentColor,
          fontFamily: theme.fontFamily,
          category: theme.category,
        },
      });
  }
  console.log(`✅ Seeded ${THEMES.length} themes`);
  return THEMES;
}

// Allow direct execution
if (process.argv[1]?.endsWith("seed-themes.ts") || process.argv[1]?.endsWith("seed-themes.mjs")) {
  seedThemes()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

