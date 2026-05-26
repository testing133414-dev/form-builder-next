# FormCraft — Full End-to-End Build Plan
> Typeform-style Form Builder SaaS · Turborepo + tRPC + Zod + Drizzle ORM + Scalar

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Tech Stack & Decisions](#2-tech-stack--decisions)
3. [Monorepo Structure](#3-monorepo-structure)
4. [Phase 0 — Starter Setup](#phase-0--starter-setup)
5. [Phase 1 — Database Schema (Drizzle)](#phase-1--database-schema-drizzle)
6. [Phase 2 — Shared Packages](#phase-2--shared-packages)
7. [Phase 3 — Backend (tRPC API)](#phase-3--backend-trpc-api)
8. [Phase 4 — Authentication](#phase-4--authentication)
9. [Phase 5 — Frontend: Creator Dashboard](#phase-5--frontend-creator-dashboard)
10. [Phase 6 — Frontend: Public Form Experience](#phase-6--frontend-public-form-experience)
11. [Phase 7 — Frontend: Landing & Marketing Pages](#phase-7--frontend-landing--marketing-pages)
12. [Phase 8 — Analytics & Response Management](#phase-8--analytics--response-management)
13. [Phase 9 — Email Notifications](#phase-9--email-notifications)
14. [Phase 10 — API Documentation (Scalar)](#phase-10--api-documentation-scalar)
15. [Phase 11 — Rate Limiting & Spam Protection](#phase-11--rate-limiting--spam-protection)
16. [Phase 12 — Seed Data & Demo Credentials](#phase-12--seed-data--demo-credentials)
17. [Phase 13 — Bonus Features](#phase-13--bonus-features)
18. [Phase 14 — Deployment](#phase-14--deployment)
19. [README Template](#readme-template)
20. [Checklist](#checklist)

---

## 1. Project Overview

**FormCraft** is a production-ready, Typeform-style form builder SaaS where:

- **Creators** sign up, build dynamic forms with multiple field types, apply themes, publish/unpublish, and analyze responses from a dashboard.
- **Respondents** fill and submit forms anonymously via a public or unlisted link — no login required.
- **Visibility modes**: `PUBLIC` (listed in explore/gallery) or `UNLISTED` (accessible only via direct link).

---

## 2. Tech Stack & Decisions

| Layer | Technology | Why |
|---|---|---|
| Monorepo | Turborepo | Required by spec |
| Frontend | Next.js 14 (App Router) | SSR + RSC, excellent DX |
| Backend | Node.js + Express (or Next.js API) with tRPC | Type-safe end-to-end |
| API Layer | tRPC v11 | Required by spec |
| Validation | Zod | Required by spec |
| ORM | Drizzle ORM | Required by spec |
| Database | PostgreSQL (Neon or Supabase) | Drizzle-native, free tier for demo |
| Auth | NextAuth.js v5 (Auth.js) | Battle-tested, works with App Router |
| Email | Resend + React Email | Modern, developer-friendly |
| API Docs | Scalar | Required by spec |
| Styling | Tailwind CSS + shadcn/ui | Fast, consistent, accessible |
| Charts | Recharts or Chart.js | For analytics dashboard |
| QR Codes | `qrcode.react` | Bonus feature |
| Rate Limiting | Upstash Redis + `@upstash/ratelimit` | Serverless-friendly |
| Deployment | Vercel (frontend) + Railway/Render (backend) | Fast free-tier deploys |
| Package Manager | pnpm | Turborepo standard |

---

## 3. Monorepo Structure

```
formcraft/
├── apps/
│   ├── web/                     # Next.js frontend (creator dashboard + public form)
│   └── api/                     # tRPC + Express backend server
├── packages/
│   ├── db/                      # Drizzle schema, migrations, seed
│   ├── schemas/                 # Zod schemas (shared between frontend & backend)
│   ├── types/                   # Shared TypeScript types & interfaces
│   ├── trpc-client/             # tRPC client setup for web app
│   ├── email/                   # React Email templates
│   └── utils/                   # Shared utility functions
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
└── README.md
```

### `turbo.json` Pipeline

```json
{
  "pipeline": {
    "build": { "dependsOn": ["^build"], "outputs": [".next/**", "dist/**"] },
    "dev": { "cache": false, "persistent": true },
    "lint": {},
    "db:migrate": { "cache": false },
    "db:seed": { "cache": false, "dependsOn": ["db:migrate"] }
  }
}
```

---

## Phase 0 — Starter Setup

### Steps

1. Clone the starter repo:
   ```bash
   git clone https://github.com/piyushgarg-dev/trpc-monorepo formcraft
   cd formcraft
   pnpm install
   ```

2. Rename/restructure per the target directory layout above.

3. Add shared `pnpm-workspace.yaml`:
   ```yaml
   packages:
     - "apps/*"
     - "packages/*"
   ```

4. Set root `package.json` with turbo scripts:
   ```json
   {
     "scripts": {
       "dev": "turbo run dev",
       "build": "turbo run build",
       "lint": "turbo run lint",
       "db:migrate": "turbo run db:migrate",
       "db:seed": "turbo run db:seed"
     }
   }
   ```

5. Create `.env.example` at root with all required keys:
   ```
   DATABASE_URL=
   NEXTAUTH_SECRET=
   NEXTAUTH_URL=
   GOOGLE_CLIENT_ID=
   GOOGLE_CLIENT_SECRET=
   RESEND_API_KEY=
   UPSTASH_REDIS_REST_URL=
   UPSTASH_REDIS_REST_TOKEN=
   NEXT_PUBLIC_APP_URL=
   NEXT_PUBLIC_API_URL=
   ```

---

## Phase 1 — Database Schema (Drizzle)

### Package: `packages/db`

```
packages/db/
├── src/
│   ├── schema/
│   │   ├── users.ts
│   │   ├── forms.ts
│   │   ├── fields.ts
│   │   ├── responses.ts
│   │   ├── answers.ts
│   │   ├── themes.ts
│   │   └── index.ts
│   ├── index.ts          # exports db client
│   └── seed.ts
├── drizzle.config.ts
└── package.json
```

### Schema Definitions

#### `users.ts`
```typescript
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name"),
  image: text("image"),
  emailVerified: timestamp("email_verified"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// NextAuth accounts & sessions tables
export const accounts = pgTable("accounts", { /* NextAuth standard */ });
export const sessions = pgTable("sessions", { /* NextAuth standard */ });
```

#### `themes.ts`
```typescript
export const themes = pgTable("themes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),            // "Neon Anime", "Matrix Terminal"
  slug: text("slug").notNull().unique(),
  description: text("description"),
  primaryColor: text("primary_color").notNull(),
  backgroundColor: text("background_color").notNull(),
  textColor: text("text_color").notNull(),
  accentColor: text("accent_color").notNull(),
  fontFamily: text("font_family").default("Inter"),
  backgroundImage: text("background_image"),  // URL or CSS gradient
  isBuiltIn: boolean("is_built_in").default(true),
  previewImageUrl: text("preview_image_url"),
  category: text("category"),               // "anime", "movies", "tech", "games"
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

#### `forms.ts`
```typescript
export const visibilityEnum = pgEnum("visibility", ["PUBLIC", "UNLISTED"]);
export const formStatusEnum = pgEnum("form_status", ["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const forms = pgTable("forms", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),       // custom or auto-generated
  title: text("title").notNull(),
  description: text("description"),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  themeId: uuid("theme_id").references(() => themes.id),
  status: formStatusEnum("status").default("DRAFT").notNull(),
  visibility: visibilityEnum("visibility").default("PUBLIC").notNull(),
  isPasswordProtected: boolean("is_password_protected").default(false),
  password: text("password"),                  // hashed
  responseLimit: integer("response_limit"),
  expiresAt: timestamp("expires_at"),
  allowMultipleResponses: boolean("allow_multiple_responses").default(true),
  showProgressBar: boolean("show_progress_bar").default(true),
  confirmationMessage: text("confirmation_message"),
  redirectUrl: text("redirect_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  publishedAt: timestamp("published_at"),
});
```

#### `fields.ts`
```typescript
export const fieldTypeEnum = pgEnum("field_type", [
  "SHORT_TEXT", "LONG_TEXT", "EMAIL", "NUMBER",
  "SINGLE_SELECT", "MULTI_SELECT", "CHECKBOX",
  "DROPDOWN", "RATING", "DATE", "PHONE", "URL",
]);

export const fields = pgTable("fields", {
  id: uuid("id").primaryKey().defaultRandom(),
  formId: uuid("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  type: fieldTypeEnum("type").notNull(),
  label: text("label").notNull(),
  placeholder: text("placeholder"),
  helpText: text("help_text"),
  isRequired: boolean("is_required").default(false).notNull(),
  order: integer("order").notNull(),
  // JSON column for type-specific config
  config: jsonb("config").default("{}"),
  // Validation rules as JSON: { min, max, pattern, minLength, maxLength }
  validations: jsonb("validations").default("{}"),
  // Conditional logic: { dependsOn: fieldId, condition: "equals", value: "x" }
  conditionalLogic: jsonb("conditional_logic"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// config examples:
// SINGLE_SELECT/MULTI_SELECT/DROPDOWN: { options: ["Option A", "Option B"] }
// RATING: { maxRating: 5, style: "stars" | "numbers" }
// NUMBER: { min: 0, max: 100, step: 1 }
```

#### `responses.ts`
```typescript
export const responses = pgTable("responses", {
  id: uuid("id").primaryKey().defaultRandom(),
  formId: uuid("form_id").notNull().references(() => forms.id, { onDelete: "cascade" }),
  respondentEmail: text("respondent_email"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata").default("{}"),   // { country, device, browser }
  completedAt: timestamp("completed_at"),
  isComplete: boolean("is_complete").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

#### `answers.ts`
```typescript
export const answers = pgTable("answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  responseId: uuid("response_id").notNull().references(() => responses.id, { onDelete: "cascade" }),
  fieldId: uuid("field_id").notNull().references(() => fields.id, { onDelete: "cascade" }),
  value: jsonb("value").notNull(),  // flexible: string, string[], number, boolean
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
```

### Relations
```typescript
// In schema/index.ts — define all Drizzle relations
export const formsRelations = relations(forms, ({ one, many }) => ({
  user: one(users, { fields: [forms.userId], references: [users.id] }),
  theme: one(themes, { fields: [forms.themeId], references: [themes.id] }),
  fields: many(fields),
  responses: many(responses),
}));
// ... similar for fields, responses, answers
```

### Migration & Config
```typescript
// drizzle.config.ts
export default defineConfig({
  schema: "./src/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
});
```

---

## Phase 2 — Shared Packages

### `packages/schemas` — Zod Schemas

```typescript
// field-config.schema.ts
export const FieldConfigSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("SHORT_TEXT"), maxLength: z.number().optional() }),
  z.object({ type: z.literal("LONG_TEXT"), maxLength: z.number().optional() }),
  z.object({ type: z.literal("EMAIL") }),
  z.object({ type: z.literal("NUMBER"), min: z.number().optional(), max: z.number().optional() }),
  z.object({ type: z.literal("SINGLE_SELECT"), options: z.array(z.string()).min(1) }),
  z.object({ type: z.literal("MULTI_SELECT"), options: z.array(z.string()).min(1) }),
  z.object({ type: z.literal("RATING"), maxRating: z.number().min(3).max(10).default(5) }),
  z.object({ type: z.literal("DATE"), minDate: z.string().optional(), maxDate: z.string().optional() }),
  // ...
]);

// form.schema.ts
export const CreateFormSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  themeId: z.string().uuid().optional(),
  visibility: z.enum(["PUBLIC", "UNLISTED"]).default("PUBLIC"),
});

export const UpdateFormSchema = CreateFormSchema.partial();

export const PublishFormSchema = z.object({
  formId: z.string().uuid(),
  confirmationMessage: z.string().optional(),
  redirectUrl: z.string().url().optional(),
  responseLimit: z.number().int().positive().optional(),
  expiresAt: z.date().optional(),
});

// field.schema.ts
export const CreateFieldSchema = z.object({
  formId: z.string().uuid(),
  type: FieldTypeEnum,
  label: z.string().min(1).max(500),
  placeholder: z.string().optional(),
  helpText: z.string().optional(),
  isRequired: z.boolean().default(false),
  order: z.number().int().min(0),
  config: z.record(z.unknown()).optional(),
  validations: z.record(z.unknown()).optional(),
});

// response-submission.schema.ts — Dynamically built at runtime per form
export const buildResponseSchema = (fields: Field[]) => {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) {
    let fieldSchema = fieldToZod(field);
    if (!field.isRequired) fieldSchema = fieldSchema.optional();
    shape[field.id] = fieldSchema;
  }
  return z.object(shape);
};
```

### `packages/types`

```typescript
// All shared TypeScript interfaces
export type FormWithFields = typeof forms.$inferSelect & {
  fields: (typeof fields.$inferSelect)[];
  theme?: typeof themes.$inferSelect;
};

export type ResponseWithAnswers = typeof responses.$inferSelect & {
  answers: (typeof answers.$inferSelect)[];
};

export type FormAnalytics = {
  totalResponses: number;
  completionRate: number;
  avgCompletionTime: number;
  responsesByDay: { date: string; count: number }[];
  fieldStats: FieldStat[];
};
```

### `packages/utils`

```typescript
// slug.ts
export const generateSlug = (title: string): string => { /* nanoid + kebab-case */ };
export const isValidSlug = (slug: string): boolean => { /* regex check */ };

// form-validation.ts
export const fieldToZod = (field: Field): z.ZodTypeAny => { /* maps field.type to Zod */ };

// analytics.ts
export const computeCompletionRate = (responses: Response[]): number => { /* ... */ };
export const groupByDay = (responses: Response[]): DayGroup[] => { /* ... */ };
```

---

## Phase 3 — Backend (tRPC API)

### App: `apps/api`

```
apps/api/
├── src/
│   ├── routers/
│   │   ├── auth.router.ts
│   │   ├── forms.router.ts
│   │   ├── fields.router.ts
│   │   ├── responses.router.ts
│   │   ├── themes.router.ts
│   │   ├── analytics.router.ts
│   │   └── public.router.ts      # unauthenticated public routes
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   └── ratelimit.middleware.ts
│   ├── trpc.ts                   # tRPC init, context, procedures
│   ├── app.ts                    # Express app setup
│   └── index.ts                  # Server entry
├── openapi.ts                    # OpenAPI spec generation for Scalar
└── package.json
```

### tRPC Context & Init

```typescript
// trpc.ts
export const createContext = async ({ req, res }: CreateExpressContextOptions) => {
  const session = await getSession(req);
  return { db, session, req, res };
};

type Context = Awaited<ReturnType<typeof createContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) { /* ... */ },
});

export const router = t.router;
export const publicProcedure = t.procedure;
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.session?.user) throw new TRPCError({ code: "UNAUTHORIZED" });
  return next({ ctx: { ...ctx, user: ctx.session.user } });
});
```

### Router Definitions

#### `forms.router.ts` (Protected)
```typescript
export const formsRouter = router({
  // List creator's forms with pagination
  list: protectedProcedure
    .input(z.object({ page: z.number().default(1), limit: z.number().default(10) }))
    .query(async ({ ctx, input }) => { /* ... */ }),

  // Get single form with fields
  get: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .query(async ({ ctx, input }) => { /* ownership check + return form+fields */ }),

  // Create form
  create: protectedProcedure
    .input(CreateFormSchema)
    .mutation(async ({ ctx, input }) => { /* insert + auto-generate slug */ }),

  // Update form metadata
  update: protectedProcedure
    .input(z.object({ id: z.string().uuid() }).merge(UpdateFormSchema))
    .mutation(async ({ ctx, input }) => { /* ownership check + update */ }),

  // Publish form
  publish: protectedProcedure
    .input(PublishFormSchema)
    .mutation(async ({ ctx, input }) => { /* set status=PUBLISHED, publishedAt */ }),

  // Unpublish form
  unpublish: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => { /* set status=DRAFT */ }),

  // Delete form
  delete: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => { /* soft delete or hard delete */ }),

  // Clone form
  clone: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => { /* deep clone form + fields */ }),
});
```

#### `fields.router.ts` (Protected)
```typescript
export const fieldsRouter = router({
  // Add field to form
  create: protectedProcedure.input(CreateFieldSchema).mutation(/* ... */),

  // Update field
  update: protectedProcedure
    .input(z.object({ id: z.string().uuid() }).merge(CreateFieldSchema.partial()))
    .mutation(/* ... */),

  // Delete field
  delete: protectedProcedure.input(z.object({ id: z.string().uuid() })).mutation(/* ... */),

  // Reorder fields (bulk update orders)
  reorder: protectedProcedure
    .input(z.object({ formId: z.string().uuid(), fieldIds: z.array(z.string().uuid()) }))
    .mutation(/* ... */),
});
```

#### `public.router.ts` (Unauthenticated)
```typescript
export const publicRouter = router({
  // Get published form by slug for rendering
  getFormBySlug: publicProcedure
    .input(z.object({ slug: z.string(), password: z.string().optional() }))
    .query(async ({ input }) => {
      // 1. Find form by slug
      // 2. If not found → throw NOT_FOUND
      // 3. If status !== PUBLISHED → throw FORBIDDEN ("Form not available")
      // 4. If password-protected and wrong password → throw UNAUTHORIZED
      // 5. If expired → throw FORBIDDEN ("Form has expired")
      // 6. If response limit reached → throw FORBIDDEN
      // 7. Return form + fields (no sensitive data)
    }),

  // Submit response (rate limited)
  submitResponse: publicProcedure
    .input(z.object({
      formId: z.string().uuid(),
      answers: z.record(z.string().uuid(), z.unknown()),
      respondentEmail: z.string().email().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // 1. Rate limit check (by IP)
      // 2. Fetch form + fields
      // 3. Dynamically build Zod schema and validate answers
      // 4. Insert response + answers in transaction
      // 5. Trigger email notification (async)
      // 6. Return success + confirmation message
    }),

  // Explore page — public forms only
  explorePublicForms: publicProcedure
    .input(z.object({
      page: z.number().default(1),
      limit: z.number().default(12),
      category: z.string().optional(),
      search: z.string().optional(),
    }))
    .query(/* return forms where status=PUBLISHED and visibility=PUBLIC */),

  // Form templates gallery
  getTemplates: publicProcedure.query(/* return featured/built-in forms */),
});
```

#### `analytics.router.ts` (Protected)
```typescript
export const analyticsRouter = router({
  getSummary: protectedProcedure
    .input(z.object({ formId: z.string().uuid() }))
    .query(/* totalResponses, completionRate, avgTime, last30days */),

  getResponsesByDay: protectedProcedure
    .input(z.object({ formId: z.string().uuid(), days: z.number().default(30) }))
    .query(/* group responses by day */),

  getFieldStats: protectedProcedure
    .input(z.object({ formId: z.string().uuid() }))
    .query(/* per-field answer distributions */),

  listResponses: protectedProcedure
    .input(z.object({
      formId: z.string().uuid(),
      page: z.number().default(1),
      limit: z.number().default(20),
      search: z.string().optional(),
    }))
    .query(/* paginated responses with answers */),

  exportCsv: protectedProcedure
    .input(z.object({ formId: z.string().uuid() }))
    .mutation(/* generate CSV string, return as data URL */),
});
```

### Root Router
```typescript
export const appRouter = router({
  auth: authRouter,
  forms: formsRouter,
  fields: fieldsRouter,
  responses: responsesRouter,
  themes: themesRouter,
  analytics: analyticsRouter,
  public: publicRouter,
});

export type AppRouter = typeof appRouter;
```

---

## Phase 4 — Authentication

### Setup: NextAuth.js v5 in `apps/web`

```typescript
// apps/web/src/auth.ts
export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: DrizzleAdapter(db),
  providers: [
    Google({ clientId, clientSecret }),
    Resend({ apiKey, from: "auth@formcraft.app" }),   // magic link
  ],
  session: { strategy: "jwt" },
  callbacks: {
    session({ session, token }) {
      session.user.id = token.sub!;
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
```

### Auth Pages
- `/login` — Google OAuth button + Email magic link input
- `/register` — Same as login (NextAuth handles both)
- Middleware protects `/dashboard/**` routes

### tRPC Auth Integration
```typescript
// Pass session from NextAuth to tRPC context via cookie/header
// In createContext, call auth() from next-auth to get session
```

---

## Phase 5 — Frontend: Creator Dashboard

### Route Structure (`apps/web/src/app`)

```
app/
├── (marketing)/           # layout with navbar + footer
│   ├── page.tsx           # Landing page
│   ├── pricing/page.tsx
│   ├── explore/page.tsx   # Public forms gallery
│   └── templates/page.tsx
├── (auth)/
│   └── login/page.tsx
├── dashboard/             # Protected, creator layout
│   ├── layout.tsx         # Sidebar + topbar
│   ├── page.tsx           # Dashboard home (stats + recent forms)
│   ├── forms/
│   │   ├── page.tsx       # Forms list
│   │   ├── new/page.tsx   # Create form
│   │   └── [id]/
│   │       ├── edit/page.tsx      # Form editor
│   │       ├── responses/page.tsx # Response viewer
│   │       └── analytics/page.tsx # Analytics dashboard
│   └── settings/page.tsx
├── f/
│   └── [slug]/page.tsx    # Public form fill page
└── api/
    ├── auth/[...nextauth]/route.ts
    └── trpc/[trpc]/route.ts
```

### Key Components

#### Form Editor (`/dashboard/forms/[id]/edit`)
```
FormEditor
├── FormMetaPanel          # Title, description, theme picker
├── FieldList              # Drag-to-reorder list of fields
│   └── FieldCard          # Each field with edit/delete
├── AddFieldPanel          # Field type picker grid
├── FieldConfigModal       # Config drawer for selected field
│   ├── LabelInput
│   ├── PlaceholderInput
│   ├── RequiredToggle
│   ├── OptionsEditor      # For select/dropdown types
│   ├── ValidationEditor   # min/max/pattern rules
│   └── ConditionalLogic   # Bonus: depends on another field
├── FormPreviewPanel       # Live preview (toggle sidebar)
└── PublishButton → PublishModal
    ├── VisibilitySelect   # PUBLIC / UNLISTED
    ├── PasswordToggle
    ├── ResponseLimitInput
    ├── ExpiryDatePicker
    └── ConfirmationMessage
```

#### Field Types Supported
| Type | Icon | Config Options |
|---|---|---|
| Short Text | `Type` | maxLength, placeholder |
| Long Text | `AlignLeft` | maxLength, rows |
| Email | `Mail` | (auto-validates) |
| Number | `Hash` | min, max, step |
| Single Select | `CircleDot` | options list |
| Multi Select | `CheckSquare` | options list, maxSelections |
| Dropdown | `ChevronDown` | options list |
| Rating | `Star` | maxRating (3-10), style |
| Date | `Calendar` | minDate, maxDate |
| Phone | `Phone` | country code |
| URL | `Link` | (auto-validates) |

#### Dashboard Home
- Total forms count, total responses, completion rate cards
- Recent forms table with status badges
- Quick actions: Create Form, View Responses

#### Forms List
- Table with: Title, Status, Responses, Created, Actions
- Filter by status (All / Draft / Published / Archived)
- Search by title
- Actions: Edit, Share (copy link + QR), Analytics, Clone, Archive, Delete

#### Theme Gallery
- Grid of theme cards with preview
- Categories: Anime, Movies, Games, Tech, OS, Events, Minimal, Dark
- Click to apply to form

---

## Phase 6 — Frontend: Public Form Experience

### Page: `/f/[slug]`

```
PublicFormPage
├── FormHeader             # Title + description + progress bar
├── FormRenderer           # Renders fields one-at-a-time (Typeform style) OR all fields
│   ├── ShortTextField
│   ├── LongTextField
│   ├── EmailField
│   ├── NumberField
│   ├── SingleSelectField  # Radio cards
│   ├── MultiSelectField   # Checkbox cards
│   ├── DropdownField
│   ├── RatingField        # Star/number rating
│   ├── DateField
│   └── ConditionalField   # Hides/shows based on logic
├── ProgressBar            # % complete
├── NavigationButtons      # Back / Next / Submit
└── ThankYouScreen         # After submit: confirmation message + confetti
```

### Error States
| Scenario | UI |
|---|---|
| Form not found | 404 illustration + "Form doesn't exist" |
| Form unpublished | "This form is no longer accepting responses" |
| Form expired | "This form has expired on {date}" |
| Response limit reached | "This form has reached its response limit" |
| Password required | Password entry screen |
| Wrong password | Inline error on password screen |

### Submission Flow
1. Client-side validate each field as user types (Zod schema)
2. On submit, call `public.submitResponse` tRPC mutation
3. Show loading state
4. On success → animate to ThankYouScreen
5. On error → show inline error with retry

---

## Phase 7 — Frontend: Landing & Marketing Pages

### Landing Page (`/`)

**Sections:**
1. **Hero** — Headline: "Build forms that feel like conversations", CTA: "Start for free", animated form preview mockup
2. **Features Grid** — 6 cards: Dynamic fields, Themes, Analytics, Shareable links, Email alerts, API access
3. **Themes Showcase** — Horizontal scroll of theme cards with live preview
4. **How it Works** — 3 steps: Create → Publish → Collect
5. **Explore Section** — 3 featured public forms (seeded)
6. **Testimonials** — Fake but realistic testimonials
7. **CTA Banner** — "Ready to build your first form?"
8. **Footer** — Links, social, copyright

### Pricing Page (`/pricing`)

**Three tiers:**
| | Free | Pro | Team |
|---|---|---|---|
| Forms | 3 | Unlimited | Unlimited |
| Responses/mo | 100 | 10,000 | Unlimited |
| Themes | 5 | All | All + Custom |
| Analytics | Basic | Advanced | Advanced |
| CSV Export | ✗ | ✓ | ✓ |
| Custom domain | ✗ | ✗ | ✓ |
| Price | $0 | $12/mo | $49/mo |

Note: Payments are UI-only (no real integration needed).

### Explore Page (`/explore`)
- Grid of all PUBLIC + PUBLISHED forms
- Search + filter by category/theme
- Each card: Form title, description, theme badge, response count, "Fill Form" CTA

### Templates Page (`/templates`)
- Curated templates grouped by use case: Feedback, Survey, Registration, Quiz, Contact
- "Use this template" → forks the form to creator's dashboard (requires login)

---

## Phase 8 — Analytics & Response Management

### Analytics Dashboard (`/dashboard/forms/[id]/analytics`)

**Widgets:**
1. **Summary Cards** — Total responses, Completion rate %, Avg completion time, Responses this week
2. **Responses Over Time** — Line chart (last 30 days, daily)
3. **Device Breakdown** — Pie chart: Desktop / Mobile / Tablet
4. **Field-by-Field Stats** — For each field:
   - Short/Long text: word cloud or top answers
   - Select/Radio: horizontal bar chart of option frequencies
   - Number/Rating: average + distribution bar
   - Date: calendar heatmap or range stats
5. **Drop-off Analysis** — Which field has the most incomplete submissions

### Response Viewer (`/dashboard/forms/[id]/responses`)
- Paginated table: respondent email (if provided), date, completion status, actions
- Click row → expand all answers
- Filter by date range, completion status
- **CSV Export** button → downloads all responses as CSV
- Search by email or answer content

---

## Phase 9 — Email Notifications

### Package: `packages/email`

**Templates (React Email):**
1. `NewResponseEmail` — Sent to creator when a new response comes in
   - Form name, response count, link to dashboard
2. `ConfirmationEmail` — Sent to respondent if they provided email
   - "Thanks for filling {form title}", summary of answers
3. `FormPublishedEmail` — Sent to creator when form is published
   - Share link, QR code embed, tips

### Email Service (`apps/api/src/services/email.service.ts`)
```typescript
import { Resend } from "resend";

export const sendNewResponseEmail = async (creator: User, form: Form, responseId: string) => {
  // Fire-and-forget, don't block response submission
};

export const sendConfirmationEmail = async (email: string, form: Form, answers: Answer[]) => {
  // Only if respondent provided email AND form has email confirmation enabled
};
```

---

## Phase 10 — API Documentation (Scalar)

### OpenAPI Spec Generation (`apps/api/openapi.ts`)

```typescript
import { generateOpenApiDocument } from "trpc-openapi";

export const openApiDocument = generateOpenApiDocument(appRouter, {
  title: "FormCraft API",
  version: "1.0.0",
  baseUrl: process.env.API_URL + "/api",
  description: "FormCraft REST-compatible API powered by tRPC",
  tags: ["forms", "fields", "responses", "themes", "public"],
});
```

### Scalar UI Route
```typescript
// apps/api/src/app.ts
import { apiReference } from "@scalar/express-api-reference";

app.get("/api/docs", apiReference({
  spec: { content: openApiDocument },
  theme: "purple",
  title: "FormCraft API Docs",
}));
```

**Documented endpoints (via trpc-openapi decorators on procedures):**
- `GET /api/public/forms/{slug}` — Get a published form
- `POST /api/public/forms/{formId}/responses` — Submit a response
- `GET /api/public/explore` — List public forms
- `GET /api/forms` — List creator's forms (auth)
- `POST /api/forms` — Create form (auth)
- `PUT /api/forms/{id}` — Update form (auth)
- `POST /api/forms/{id}/publish` — Publish form (auth)
- `GET /api/forms/{id}/analytics` — Get analytics (auth)

---

## Phase 11 — Rate Limiting & Spam Protection

### Implementation

```typescript
// packages/utils/src/ratelimit.ts
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

export const formSubmissionRatelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "10 m"),  // 5 submissions per 10 min per IP
  analytics: true,
  prefix: "formcraft:submit",
});

export const exploreRatelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(60, "1 m"),
  prefix: "formcraft:explore",
});
```

### Applied in `public.router.ts`
```typescript
submitResponse: publicProcedure
  .input(/* ... */)
  .mutation(async ({ ctx, input }) => {
    const ip = ctx.req.ip ?? "anonymous";
    const { success, reset } = await formSubmissionRatelimit.limit(`${ip}:${input.formId}`);
    if (!success) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: `Rate limit exceeded. Try again in ${Math.ceil((reset - Date.now()) / 1000)}s`,
      });
    }
    // ... proceed
  }),
```

### Additional Protection
- Honeypot hidden field in public form HTML
- CSRF protection via tRPC mutation tokens
- Input sanitization before DB insert

---

## Phase 12 — Seed Data & Demo Credentials

### `packages/db/src/seed.ts`

#### Demo User
```
Email: demo@formcraft.app
Password: (magic link — use Google OAuth in demo)
Google Account: demo@formcraft.app
```

#### Themes to Seed (15 built-in themes)

| Name | Category | Palette |
|---|---|---|
| Matrix Terminal | Movies | Neon green on black |
| Neon Anime | Anime | Purple/pink gradients |
| Cyberpunk 2077 | Games | Yellow/dark blue |
| Notion Dark | Tech | Off-white on near-black |
| Apple Minimalist | Tech | Pure white + SF Pro |
| Ubuntu Aubergine | OS | Canonical purple |
| Windows XP Nostalgia | OS | Classic blue/teal |
| Hogwarts Legacy | Movies | Dark burgundy + gold |
| Dune Desert | Movies | Sand + rust orange |
| Hacker News | Communities | Orange on white |
| DEF CON | Events | Red/black terminal |
| Y Combinator | Startups | Orange + black |
| Studio Ghibli | Anime | Soft pastels |
| Dark Souls | Games | Grey + ember orange |
| Retro Arcade | Games | Pixel neon on black |

#### Sample Forms to Seed (5 forms)

**Form 1: "Which Studio Ghibli Film Are You?" (PUBLIC)**
- Theme: Studio Ghibli
- Fields: name (short text), age group (single select), favorite season (single select), spirit animal (dropdown), one word to describe you (short text), favorite type of adventure (single select)
- 150 seeded responses

**Form 2: "Hackathon Team Registration 2025" (PUBLIC)**
- Theme: DEF CON / Hacker News
- Fields: team name, team lead email, team size (number), tech stack (multi select), idea description (long text), github profile (URL), discord handle (short text)
- 80 seeded responses

**Form 3: "Rate Your Indie Game Experience" (PUBLIC)**
- Theme: Retro Arcade
- Fields: game title they played (short text), rating (rating 1-5), favorite mechanic (single select), bugs encountered (multi select), would recommend (single select), written review (long text)
- 200 seeded responses

**Form 4: "Y Combinator Startup Survey" (UNLISTED)**
- Theme: Y Combinator
- Fields: startup name, stage (dropdown), primary market (single select), current MRR range (single select), biggest challenge (long text), email (email)
- 45 seeded responses

**Form 5: "Anime Season Tier List" (PUBLIC)**
- Theme: Neon Anime
- Fields: name, current season watching (multi select), all-time fav anime (short text), opinion on filler arcs (single select), rating this season (rating 1-10), message to studios (long text)
- 320 seeded responses

#### Seed Script Structure
```typescript
// seed.ts
async function main() {
  console.log("🌱 Seeding FormCraft...");
  await seedThemes();
  const user = await seedDemoUser();
  await seedForms(user.id);
  await seedResponses();
  console.log("✅ Seeding complete!");
}
```

---

## Phase 13 — Bonus Features

Implement these after core is complete, in priority order:

### Priority 1 — High Impact
- [ ] **Form Preview** — Toggle preview panel in editor, renders live form
- [ ] **CSV Export** — Button in responses page, returns CSV download
- [ ] **QR Code Sharing** — `qrcode.react` in share modal
- [ ] **Custom Slugs** — Let creators set human-readable slug in publish settings

### Priority 2 — Medium Impact
- [ ] **Form Cloning** — "Duplicate" action on forms list
- [ ] **Response Limit & Expiry** — Already in schema, wire up UI
- [ ] **Charts in Analytics** — Recharts line chart + bar charts for field stats
- [ ] **Password-Protected Forms** — Lock screen on public form page

### Priority 3 — Advanced
- [ ] **Conditional Logic** — Show/hide fields based on previous answers
- [ ] **Multi-Page Forms** — Group fields into pages with Back/Next
- [ ] **Form Templates** — "Use this template" flow from explore page
- [ ] **Admin Dashboard** — `/admin` with all users, forms, responses

---

## Phase 14 — Deployment

### Frontend — Vercel
```bash
# apps/web
# vercel.json
{
  "buildCommand": "cd ../.. && pnpm turbo run build --filter=web",
  "installCommand": "pnpm install",
  "framework": "nextjs"
}
```

Environment Variables in Vercel:
- `DATABASE_URL`
- `NEXTAUTH_SECRET`
- `NEXTAUTH_URL` (= https://formcraft.app)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`
- `RESEND_API_KEY`
- `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`
- `NEXT_PUBLIC_API_URL`

### Backend — Railway (or Render)
```bash
# apps/api
# railway.toml
[build]
  builder = "nixpacks"
  buildCommand = "pnpm turbo run build --filter=api"

[deploy]
  startCommand = "node dist/index.js"
```

### Database — Neon (PostgreSQL)
- Create project on neon.tech
- Copy connection string to `DATABASE_URL`
- Run: `pnpm db:migrate && pnpm db:seed`

### Post-Deployment Checklist
- [ ] Auth callback URLs updated in Google Console
- [ ] All env vars set in Vercel + Railway
- [ ] Database migrated and seeded
- [ ] Demo credentials tested on live URL
- [ ] Scalar docs accessible at `/api/docs`
- [ ] Public explore page shows seeded forms
- [ ] Form submission works from public URL
- [ ] Email notifications firing (check Resend dashboard)
- [ ] Rate limiting active (test with rapid requests)

---

## README Template

```markdown
# FormCraft 🚀

> A production-ready Typeform-style form builder built with Turborepo, tRPC, Zod, Drizzle ORM, and Next.js.

## 🔗 Links

| Resource | URL |
|---|---|
| Live Demo | https://formcraft.vercel.app |
| API Docs (Scalar) | https://api.formcraft.app/api/docs |
| GitHub | https://github.com/your-username/formcraft |

## 🔑 Demo Credentials

| Field | Value |
|---|---|
| Email | demo@formcraft.app |
| Auth | Google OAuth (click "Sign in with Google") |

## 🛠 Tech Stack

- **Monorepo**: Turborepo + pnpm
- **Frontend**: Next.js 14 (App Router), Tailwind CSS, shadcn/ui
- **Backend**: tRPC v11, Express
- **Database**: PostgreSQL (Neon) via Drizzle ORM
- **Auth**: NextAuth.js v5
- **Validation**: Zod
- **Email**: Resend + React Email
- **Rate Limiting**: Upstash Redis
- **API Docs**: Scalar

## 🚀 Local Setup

\`\`\`bash
git clone https://github.com/your-username/formcraft
cd formcraft
cp .env.example .env   # fill in your values
pnpm install
pnpm db:migrate
pnpm db:seed
pnpm dev
\`\`\`

## 📁 Project Structure

[...monorepo tree...]

## 🎨 Themes

15 built-in themes across categories: Anime, Movies, Games, Tech, OS, Startups, Events, Communities.

## ✨ Features

[full feature list...]
```

---

## Checklist

### Core Requirements
- [ ] Turborepo monorepo with `apps/web` + `apps/api`
- [ ] Shared packages: `db`, `schemas`, `types`, `utils`, `email`, `trpc-client`
- [ ] Drizzle ORM with PostgreSQL schema (users, forms, fields, responses, answers, themes)
- [ ] Zod schemas in shared package, used in both frontend and backend
- [ ] tRPC routers: auth, forms, fields, responses, analytics, themes, public
- [ ] NextAuth.js authentication (Google + magic link)
- [ ] Protected creator dashboard
- [ ] Form editor with drag-to-reorder fields
- [ ] All 8+ field types implemented
- [ ] Form publish/unpublish with visibility (PUBLIC / UNLISTED)
- [ ] Public form fill page (`/f/[slug]`)
- [ ] Visibility + edge case error handling (unpublished, expired, limit reached)
- [ ] Response collection with Zod validation per form schema
- [ ] Analytics dashboard (charts + summary)
- [ ] Response viewer with pagination + CSV export
- [ ] Email notifications (creator on new response, respondent confirmation)
- [ ] Rate limiting on public submission API
- [ ] Scalar API documentation at `/api/docs`
- [ ] Landing page
- [ ] Pricing page
- [ ] Explore page (public forms)
- [ ] 5 seeded forms with 50-320 seeded responses each
- [ ] Demo credentials documented in README
- [ ] Deployed + accessible demo

### Bonus Features
- [ ] Form preview before publishing
- [ ] QR code sharing
- [ ] Custom slugs
- [ ] CSV export
- [ ] Password-protected forms
- [ ] Response limit + expiry
- [ ] Form cloning
- [ ] Conditional logic
- [ ] Multi-page forms
- [ ] Templates gallery
- [ ] Admin dashboard

---

## Development Order

```
Week 1 (Days 1-3): Foundation
  Day 1: Repo setup, turbo config, db schema, migrations
  Day 2: Shared packages (schemas, types, utils)
  Day 3: tRPC backend setup, all routers scaffolded

Week 1 (Days 4-7): Core Features
  Day 4: Auth (NextAuth) + creator dashboard shell
  Day 5: Form editor UI + field management
  Day 6: Public form fill page + submission flow
  Day 7: Analytics + response viewer

Week 2 (Days 1-3): Polish
  Day 8: Email notifications + rate limiting
  Day 9: Landing page + pricing + explore page
  Day 10: Scalar docs + seed data + themes

Week 2 (Days 4-5): Deploy + Bonus
  Day 11: Deployment (Vercel + Railway + Neon)
  Day 12: Bonus features (QR, CSV export, preview, clone)
  Day 13: Testing, README, final polish
```

---

*FormCraft Build Plan v1.0 — Ready to ship. 🚀*
