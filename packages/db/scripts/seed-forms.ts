import { db, usersTable, formsTable, fieldsTable, responsesTable, answersTable, themesTable } from "../src/index";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

// --- Helpers ---
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickN<T>(arr: T[], n: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, n);
}

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
  return `${base}-${nanoid(6)}`;
}

function randomDate(daysBack: number): Date {
  const now = Date.now();
  const past = now - daysBack * 24 * 60 * 60 * 1000;
  return new Date(past + Math.random() * (now - past));
}

// --- Demo User ---
async function getOrCreateDemoUser(): Promise<string> {
  const [existing] = await db.select().from(usersTable).limit(1);
  if (existing) return existing.id;

  const [user] = await db
    .insert(usersTable)
    .values({
      email: "demo@formcraft.app",
      firstName: "Demo",
      lastName: "User",
      profileImageUrl: null,
    })
    .returning();
  return user.id;
}

// --- Theme lookup ---
async function getThemeBySlug(slug: string): Promise<string | null> {
  const [theme] = await db.select().from(themesTable).where(eq(themesTable.slug, slug));
  return theme?.id ?? null;
}

// --- Form Definitions ---
interface FormDef {
  title: string;
  description: string;
  themeSlug: string;
  visibility: "PUBLIC" | "UNLISTED";
  responseCount: number;
  fields: FieldDef[];
}

interface FieldDef {
  type: string;
  label: string;
  placeholder?: string;
  helpText?: string;
  isRequired: boolean;
  config?: Record<string, unknown>;
  generateAnswer: () => unknown;
}

// --- NAMES POOL ---
const FIRST_NAMES = ["Yuki", "Kai", "Luna", "Aria", "Zara", "Ren", "Miko", "Sora", "Nova", "Leo", "Emma", "Liam", "Aiden", "Olivia", "Chloe", "Maya", "Ethan", "Noah", "Sakura", "Hana", "Ryu", "Jin", "Akira", "Mei", "Taro", "Sam", "Alex", "Jordan", "Casey", "Riley"];

const FORM_DEFS: FormDef[] = [
  // Form 1: Studio Ghibli Quiz
  {
    title: "Which Studio Ghibli Film Are You?",
    description: "Discover which Miyazaki masterpiece matches your personality! Answer a few whimsical questions and find out.",
    themeSlug: "studio-ghibli",
    visibility: "PUBLIC",
    responseCount: 150,
    fields: [
      {
        type: "SHORT_TEXT",
        label: "What's your name?",
        placeholder: "Your name...",
        isRequired: true,
        generateAnswer: () => pick(FIRST_NAMES),
      },
      {
        type: "SINGLE_SELECT",
        label: "Which age group do you belong to?",
        isRequired: true,
        config: { options: ["Under 18", "18-24", "25-34", "35-44", "45+"] },
        generateAnswer: () => pick(["Under 18", "18-24", "25-34", "35-44", "45+"]),
      },
      {
        type: "SINGLE_SELECT",
        label: "What's your favorite season?",
        isRequired: true,
        config: { options: ["Spring 🌸", "Summer ☀️", "Autumn 🍂", "Winter ❄️"] },
        generateAnswer: () => pick(["Spring 🌸", "Summer ☀️", "Autumn 🍂", "Winter ❄️"]),
      },
      {
        type: "DROPDOWN",
        label: "Pick your spirit animal",
        isRequired: true,
        config: { options: ["Cat", "Wolf", "Bird", "Fish", "Forest Spirit", "Dragon"] },
        generateAnswer: () => pick(["Cat", "Wolf", "Bird", "Fish", "Forest Spirit", "Dragon"]),
      },
      {
        type: "SHORT_TEXT",
        label: "One word to describe yourself",
        placeholder: "e.g. Curious, Adventurous, Kind...",
        isRequired: true,
        generateAnswer: () => pick(["Curious", "Adventurous", "Kind", "Dreamy", "Brave", "Gentle", "Resilient", "Creative", "Free", "Warm"]),
      },
      {
        type: "SINGLE_SELECT",
        label: "What type of adventure calls to you?",
        isRequired: true,
        config: { options: ["A magical journey through forests", "Flying high above the clouds", "Exploring a hidden underwater kingdom", "Discovering an enchanted castle"] },
        generateAnswer: () => pick(["A magical journey through forests", "Flying high above the clouds", "Exploring a hidden underwater kingdom", "Discovering an enchanted castle"]),
      },
    ],
  },

  // Form 2: Hackathon Registration
  {
    title: "Hackathon Team Registration 2025",
    description: "Register your team for the annual hackathon! We need some details to get you set up.",
    themeSlug: "def-con",
    visibility: "PUBLIC",
    responseCount: 80,
    fields: [
      {
        type: "SHORT_TEXT",
        label: "Team Name",
        placeholder: "e.g. Code Wizards",
        isRequired: true,
        generateAnswer: () => pick(["Code Wizards", "Bit Busters", "Neural Networks", "Stack Overflow", "Debug Dragons", "Binary Bandits", "Algo Avengers", "Pixel Pirates", "Syntax Sorcerers", "Data Demons", "Lambda Lords", "Cache Cowboys", "Hash Heroes", "Query Queens", "Merge Masters"]) + ` ${nanoid(3)}`,
      },
      {
        type: "EMAIL",
        label: "Team Lead Email",
        placeholder: "lead@example.com",
        isRequired: true,
        generateAnswer: () => `${pick(FIRST_NAMES).toLowerCase()}${Math.floor(Math.random() * 999)}@example.com`,
      },
      {
        type: "NUMBER",
        label: "Team Size",
        helpText: "How many members in your team? (2-5)",
        isRequired: true,
        config: { min: 2, max: 5 },
        generateAnswer: () => Math.floor(Math.random() * 4) + 2,
      },
      {
        type: "MULTI_SELECT",
        label: "Tech Stack",
        helpText: "Select all technologies your team will use",
        isRequired: true,
        config: { options: ["React", "Node.js", "Python", "Rust", "Go", "TypeScript", "PostgreSQL", "Redis", "Docker", "AWS"] },
        generateAnswer: () => pickN(["React", "Node.js", "Python", "Rust", "Go", "TypeScript", "PostgreSQL", "Redis", "Docker", "AWS"], Math.floor(Math.random() * 4) + 2),
      },
      {
        type: "LONG_TEXT",
        label: "Describe your project idea",
        placeholder: "Tell us about the problem you want to solve...",
        isRequired: true,
        generateAnswer: () => pick([
          "Building an AI-powered code review tool that catches security vulnerabilities before they reach production.",
          "A decentralized voting platform using zero-knowledge proofs for anonymous yet verifiable elections.",
          "Real-time collaborative whiteboard for remote teams with AI-assisted diagram generation.",
          "An accessibility-first browser extension that makes any website usable for visually impaired users.",
          "Smart contract auditing tool that uses LLMs to find common Solidity vulnerabilities.",
          "A developer productivity dashboard that aggregates metrics from GitHub, Jira, and CI/CD pipelines.",
          "Carbon footprint tracker for software deployments — measure the environmental cost of your cloud usage.",
          "Open-source alternative to Calendly with AI scheduling that learns your preferences.",
        ]),
      },
      {
        type: "URL",
        label: "GitHub Profile",
        placeholder: "https://github.com/username",
        isRequired: false,
        generateAnswer: () => `https://github.com/${pick(FIRST_NAMES).toLowerCase()}${Math.floor(Math.random() * 99)}`,
      },
      {
        type: "SHORT_TEXT",
        label: "Discord Handle",
        placeholder: "username#1234",
        isRequired: false,
        generateAnswer: () => `${pick(FIRST_NAMES).toLowerCase()}_dev`,
      },
    ],
  },

  // Form 3: Indie Game Rating
  {
    title: "Rate Your Indie Game Experience",
    description: "Played an indie game recently? Share your thoughts and help fellow gamers discover hidden gems!",
    themeSlug: "retro-arcade",
    visibility: "PUBLIC",
    responseCount: 200,
    fields: [
      {
        type: "SHORT_TEXT",
        label: "Which game did you play?",
        placeholder: "Game title...",
        isRequired: true,
        generateAnswer: () => pick(["Hollow Knight", "Celeste", "Hades", "Stardew Valley", "Undertale", "Cuphead", "Dead Cells", "Ori and the Blind Forest", "Slay the Spire", "Disco Elysium", "Outer Wilds", "Subnautica", "Terraria", "Factorio", "RimWorld"]),
      },
      {
        type: "RATING",
        label: "Overall rating",
        helpText: "How would you rate this game?",
        isRequired: true,
        config: { max: 5 },
        generateAnswer: () => Math.floor(Math.random() * 3) + 3, // bias toward 3-5
      },
      {
        type: "SINGLE_SELECT",
        label: "Favorite game mechanic",
        isRequired: true,
        config: { options: ["Combat system", "Puzzle solving", "Exploration", "Story/narrative", "Base building", "Platforming"] },
        generateAnswer: () => pick(["Combat system", "Puzzle solving", "Exploration", "Story/narrative", "Base building", "Platforming"]),
      },
      {
        type: "MULTI_SELECT",
        label: "Any bugs encountered?",
        isRequired: false,
        config: { options: ["Visual glitches", "Audio issues", "Crash to desktop", "Save corruption", "Performance drops", "None — smooth experience!"] },
        generateAnswer: () => pickN(["Visual glitches", "Audio issues", "Performance drops", "None — smooth experience!"], Math.floor(Math.random() * 2) + 1),
      },
      {
        type: "SINGLE_SELECT",
        label: "Would you recommend this game?",
        isRequired: true,
        config: { options: ["Absolutely, a must-play!", "Yes, with minor reservations", "Maybe, depends on taste", "Not really", "No, skip it"] },
        generateAnswer: () => pick(["Absolutely, a must-play!", "Yes, with minor reservations", "Maybe, depends on taste"]),
      },
      {
        type: "LONG_TEXT",
        label: "Write a short review",
        placeholder: "Share your thoughts...",
        isRequired: false,
        generateAnswer: () => pick([
          "Incredible art direction and tight controls. The difficulty curve is perfect — challenging but never unfair.",
          "One of the best indie games I've ever played. The soundtrack alone is worth the price of admission.",
          "Beautiful pixel art and surprisingly deep combat. Spent way more hours than I planned.",
          "Great atmosphere and world-building. The story unfolds naturally through exploration.",
          "Solid gameplay loop that keeps you coming back. The roguelike elements add tons of replayability.",
          "A masterpiece in game design. Every mechanic serves the narrative in meaningful ways.",
          "Fun but occasionally frustrating. Some sections feel artificially difficult.",
          "Charming and heartfelt. The characters are memorable and the writing is sharp.",
        ]),
      },
    ],
  },

  // Form 4: Y Combinator Survey
  {
    title: "Y Combinator Startup Survey",
    description: "Help us understand the current startup landscape. This survey is for founders and early-stage employees.",
    themeSlug: "y-combinator",
    visibility: "UNLISTED",
    responseCount: 45,
    fields: [
      {
        type: "SHORT_TEXT",
        label: "Startup Name",
        placeholder: "Your startup's name",
        isRequired: true,
        generateAnswer: () => pick(["NeoStack", "DataPulse", "CloudForge", "PixelMind", "SynthLab", "Aether AI", "QuantumLeap", "VoxelTech", "CyberNest", "FluxEngine", "HyperNode", "DeepCore", "NexGen", "StarTrace", "ZenithOS"]),
      },
      {
        type: "DROPDOWN",
        label: "What stage is your startup?",
        isRequired: true,
        config: { options: ["Idea stage", "MVP / Pre-launch", "Launched / Early traction", "Growing / PMF found", "Scaling / Series A+"] },
        generateAnswer: () => pick(["Idea stage", "MVP / Pre-launch", "Launched / Early traction", "Growing / PMF found", "Scaling / Series A+"]),
      },
      {
        type: "SINGLE_SELECT",
        label: "Primary market",
        isRequired: true,
        config: { options: ["B2B SaaS", "B2C App", "Developer Tools", "FinTech", "HealthTech", "EdTech", "AI/ML", "Marketplace", "Other"] },
        generateAnswer: () => pick(["B2B SaaS", "Developer Tools", "FinTech", "AI/ML", "B2C App", "EdTech"]),
      },
      {
        type: "SINGLE_SELECT",
        label: "Current MRR range",
        isRequired: true,
        config: { options: ["$0 (pre-revenue)", "$1 - $1K", "$1K - $10K", "$10K - $50K", "$50K - $100K", "$100K+"] },
        generateAnswer: () => pick(["$0 (pre-revenue)", "$1 - $1K", "$1K - $10K", "$10K - $50K"]),
      },
      {
        type: "LONG_TEXT",
        label: "What's your biggest challenge right now?",
        placeholder: "Be honest — we've all been there...",
        isRequired: true,
        generateAnswer: () => pick([
          "Finding product-market fit. We have early users but retention isn't where we need it to be.",
          "Hiring. It's incredibly hard to find senior engineers willing to take the startup risk.",
          "Fundraising in the current environment. Investors want to see more traction before committing.",
          "Scaling our infrastructure while keeping costs manageable as we grow.",
          "Balancing speed with quality. We need to ship fast but technical debt is piling up.",
          "Customer acquisition cost is too high. Need to find more efficient marketing channels.",
          "Navigating regulations in our industry while trying to move quickly.",
          "Building a team culture that can survive the intensity of early-stage startup life.",
        ]),
      },
      {
        type: "EMAIL",
        label: "Your email (for follow-up)",
        placeholder: "founder@startup.com",
        isRequired: false,
        generateAnswer: () => `${pick(FIRST_NAMES).toLowerCase()}@${pick(["startup", "company", "venture", "labs", "tech"])}.io`,
      },
    ],
  },

  // Form 5: Anime Season Tier List
  {
    title: "Anime Season Tier List",
    description: "Rate the current anime season! Tell us what you're watching, your all-time favorites, and your hot takes.",
    themeSlug: "neon-anime",
    visibility: "PUBLIC",
    responseCount: 320,
    fields: [
      {
        type: "SHORT_TEXT",
        label: "What's your name / alias?",
        placeholder: "Your otaku name...",
        isRequired: true,
        generateAnswer: () => pick([...FIRST_NAMES, "OtakuKing", "AnimeFan42", "WeebLord", "SenpaiNoticed", "NarutoRunner", "DeathNoteL", "GhibliStan", "MangaReader", "SailorMoonFan", "DragonBallZ"]),
      },
      {
        type: "MULTI_SELECT",
        label: "What are you watching this season?",
        helpText: "Select all that apply",
        isRequired: true,
        config: { options: ["Solo Leveling S2", "Demon Slayer", "My Hero Academia", "Jujutsu Kaisen", "Spy x Family", "Chainsaw Man", "Oshi no Ko", "One Piece", "Bleach TYBW", "Frieren"] },
        generateAnswer: () => pickN(["Solo Leveling S2", "Demon Slayer", "My Hero Academia", "Jujutsu Kaisen", "Spy x Family", "Chainsaw Man", "Oshi no Ko", "One Piece", "Bleach TYBW", "Frieren"], Math.floor(Math.random() * 4) + 2),
      },
      {
        type: "SHORT_TEXT",
        label: "All-time favorite anime",
        placeholder: "The one that started it all...",
        isRequired: true,
        generateAnswer: () => pick(["Steins;Gate", "Attack on Titan", "Fullmetal Alchemist: Brotherhood", "Death Note", "Cowboy Bebop", "Neon Genesis Evangelion", "Code Geass", "Hunter x Hunter", "One Piece", "Naruto", "Dragon Ball Z", "Mob Psycho 100", "Vinland Saga", "Made in Abyss"]),
      },
      {
        type: "SINGLE_SELECT",
        label: "Your opinion on filler arcs?",
        isRequired: true,
        config: { options: ["Love them — more content is more content", "They're fine if done well", "Skip them every time", "They ruin the pacing", "Depends on the show"] },
        generateAnswer: () => pick(["They're fine if done well", "Skip them every time", "They ruin the pacing", "Depends on the show"]),
      },
      {
        type: "RATING",
        label: "Rate this anime season overall",
        helpText: "1 = terrible, 10 = legendary",
        isRequired: true,
        config: { max: 10 },
        generateAnswer: () => Math.floor(Math.random() * 5) + 5, // bias 5-10
      },
      {
        type: "LONG_TEXT",
        label: "Message to anime studios",
        placeholder: "If studios could hear you...",
        isRequired: false,
        generateAnswer: () => pick([
          "Please stop rushing adaptations. Take your time and do the source material justice!",
          "More original anime please! Not everything needs to be an adaptation.",
          "Better animation quality over quantity. We'd rather wait for good animation.",
          "Pay your animators fairly! The industry needs better working conditions.",
          "Keep making seasonal anime accessible to new fans. Not everyone has watched 1000 episodes.",
          "The current season is peak. Keep this energy going!",
          "Stop with the isekai oversaturation. We need more variety in genres.",
          "Thank you for adapting manga that deserved the anime treatment. Keep it up!",
          "Dub releases should be closer to sub releases. The gap is frustrating.",
          "More anime movies in theaters worldwide please! Don't just limit to Japan.",
        ]),
      },
    ],
  },
];

// --- Seed Functions ---
export async function seedForms() {
  console.log("📋 Seeding forms and responses...");
  const userId = await getOrCreateDemoUser();

  await db.delete(formsTable).where(eq(formsTable.userId, userId));

  for (const formDef of FORM_DEFS) {
    console.log(`  → Creating: "${formDef.title}"`);

    const themeId = await getThemeBySlug(formDef.themeSlug);
    const slug = generateSlug(formDef.title);

    // Create form
    const [form] = await db
      .insert(formsTable)
      .values({
        slug,
        title: formDef.title,
        description: formDef.description,
        userId,
        themeId,
        status: "PUBLISHED",
        visibility: formDef.visibility,
        publishedAt: randomDate(60),
        showProgressBar: true,
        confirmationMessage: "Thank you for your response! 🎉",
      })
      .returning();

    // Create fields
    const fieldRecords = [];
    for (let i = 0; i < formDef.fields.length; i++) {
      const f = formDef.fields[i];
      const [field] = await db
        .insert(fieldsTable)
        .values({
          formId: form.id,
          type: f.type as any,
          label: f.label,
          placeholder: f.placeholder,
          helpText: f.helpText,
          isRequired: f.isRequired,
          order: i,
          config: (f.config ?? {}) as any,
          validations: {} as any,
        })
        .returning();
      fieldRecords.push({ ...field, generateAnswer: f.generateAnswer });
    }

    // Create responses
    const batchSize = 50;
    for (let batch = 0; batch < formDef.responseCount; batch += batchSize) {
      const count = Math.min(batchSize, formDef.responseCount - batch);
      for (let j = 0; j < count; j++) {
        const createdAt = randomDate(90);
        const [response] = await db
          .insert(responsesTable)
          .values({
            formId: form.id,
            respondentEmail: Math.random() > 0.6 ? `${pick(FIRST_NAMES).toLowerCase()}${Math.floor(Math.random() * 999)}@example.com` : null,
            isComplete: Math.random() > 0.05, // 95% completion rate
            completedAt: createdAt,
            metadata: {} as any,
            createdAt,
          })
          .returning();

        // Create answers
        const answerValues = fieldRecords.map((field) => ({
          responseId: response.id,
          fieldId: field.id,
          value: field.generateAnswer() as any,
        }));

        if (answerValues.length > 0) {
          await db.insert(answersTable).values(answerValues);
        }
      }
    }

    console.log(`    ✅ ${formDef.responseCount} responses seeded`);
  }

  console.log(`✅ Seeded ${FORM_DEFS.length} forms with responses`);
}

// Allow direct execution
if (process.argv[1]?.endsWith("seed-forms.ts") || process.argv[1]?.endsWith("seed-forms.mjs")) {
  seedForms()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

