import express, { type Express } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import { authMiddleware } from "./middlewares/authMiddleware";
import router from "./routes";
import { logger } from "./lib/logger";
import { apiReference } from "@scalar/express-api-reference";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter, createContext } from "./trpc";

const app: Express = express();

app.disable("etag");

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

app.use(cors({ credentials: true, origin: true }));
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(authMiddleware);

// ─── Upstash Rate Limiting ──────────────────────────────────────────────────
// Uses Upstash Redis sliding-window rate limiting if env vars are present,
// otherwise falls back to in-memory express-rate-limit.
let rateLimitMiddleware: express.RequestHandler;

const hasUpstash = process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN;

if (hasUpstash) {
  // Dynamic import at startup to avoid crashing if keys are absent
  const { Redis } = await import("@upstash/redis");
  const { Ratelimit } = await import("@upstash/ratelimit");

  const redis = Redis.fromEnv();

  const submitLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(5, "10 m"),
    analytics: true,
    prefix: "formcraft:submit",
  });

  const exploreLimiter = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(60, "1 m"),
    analytics: true,
    prefix: "formcraft:explore",
  });

  // Submit endpoint limiter
  app.use("/api/public/forms/:formId/submit", async (req, res, next) => {
    try {
      const ip = req.ip || (req.headers["x-forwarded-for"] as string) || "127.0.0.1";
      const { success, limit, reset, remaining } = await submitLimiter.limit(`${ip}:${req.params.formId}`);
      res.set("X-RateLimit-Limit", limit.toString());
      res.set("X-RateLimit-Remaining", remaining.toString());
      res.set("X-RateLimit-Reset", reset.toString());
      if (!success) {
        const retryAfter = Math.ceil((reset - Date.now()) / 1000);
        res.status(429).json({ error: `Rate limit exceeded. Try again in ${retryAfter}s` });
        return;
      }
      next();
    } catch {
      next(); // Fallback if Redis fails
    }
  });

  // Explore endpoint limiter
  app.use("/api/public/explore", async (req, res, next) => {
    try {
      const ip = req.ip || (req.headers["x-forwarded-for"] as string) || "127.0.0.1";
      const { success, limit, reset, remaining } = await exploreLimiter.limit(ip);
      res.set("X-RateLimit-Limit", limit.toString());
      res.set("X-RateLimit-Remaining", remaining.toString());
      res.set("X-RateLimit-Reset", reset.toString());
      if (!success) {
        res.status(429).json({ error: "Too many requests. Please try again later." });
        return;
      }
      next();
    } catch {
      next();
    }
  });

  logger.info("✅ Upstash Redis rate limiting enabled");
} else {
  // Fallback: in-memory express-rate-limit
  const rateLimit = (await import("express-rate-limit")).default;
  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use("/api/public", limiter);
  logger.info("⚠️  Using in-memory rate limiting (set UPSTASH_REDIS_REST_URL for production)");
}

// ─── Scalar API Documentation ───────────────────────────────────────────────
const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "FormCraft API",
    version: "1.0.0",
    description: "FormCraft REST-compatible API powered by tRPC. Build forms, collect responses, analyze data.",
  },
  servers: [
    { url: process.env.API_URL || "http://localhost:4000", description: "API Server" },
  ],
  tags: [
    { name: "forms", description: "Form CRUD operations (auth required)" },
    { name: "fields", description: "Field management within forms" },
    { name: "responses", description: "Response viewing & export" },
    { name: "analytics", description: "Form analytics & stats" },
    { name: "themes", description: "Theme listing" },
    { name: "public", description: "Public form access & submission (no auth)" },
    { name: "auth", description: "Authentication & session management" },
  ],
  paths: {
    "/api/forms": {
      get: {
        tags: ["forms"],
        summary: "List creator's forms",
        description: "Returns paginated list of forms owned by the authenticated user.",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "status", in: "query", schema: { type: "string", enum: ["DRAFT", "PUBLISHED", "ARCHIVED"] } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "List of forms with pagination" } },
        security: [{ cookieAuth: [] }],
      },
      post: {
        tags: ["forms"],
        summary: "Create a new form",
        requestBody: {
          content: { "application/json": { schema: { type: "object", properties: {
            title: { type: "string" },
            description: { type: "string" },
            themeId: { type: "string" },
            visibility: { type: "string", enum: ["PUBLIC", "UNLISTED"] },
          }, required: ["title"] } } },
        },
        responses: { "201": { description: "Created form" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{id}": {
      get: {
        tags: ["forms"],
        summary: "Get form by ID",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Form details with fields" } },
        security: [{ cookieAuth: [] }],
      },
      patch: {
        tags: ["forms"],
        summary: "Update form",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Updated form" } },
        security: [{ cookieAuth: [] }],
      },
      delete: {
        tags: ["forms"],
        summary: "Delete form",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "204": { description: "Deleted" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{id}/publish": {
      post: {
        tags: ["forms"],
        summary: "Publish a form",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Published form" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{id}/unpublish": {
      post: {
        tags: ["forms"],
        summary: "Unpublish a form",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Unpublished form" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{id}/clone": {
      post: {
        tags: ["forms"],
        summary: "Clone a form",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "201": { description: "Cloned form" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{formId}/fields": {
      post: {
        tags: ["fields"],
        summary: "Add field to form",
        parameters: [{ name: "formId", in: "path", required: true, schema: { type: "string" } }],
        responses: { "201": { description: "Created field" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/fields/{id}": {
      patch: {
        tags: ["fields"],
        summary: "Update a field",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Updated field" } },
        security: [{ cookieAuth: [] }],
      },
      delete: {
        tags: ["fields"],
        summary: "Delete a field",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
        responses: { "204": { description: "Deleted" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{formId}/fields/reorder": {
      post: {
        tags: ["fields"],
        summary: "Reorder fields in a form",
        parameters: [{ name: "formId", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Reordered fields" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{formId}/responses": {
      get: {
        tags: ["responses"],
        summary: "List form responses",
        parameters: [
          { name: "formId", in: "path", required: true, schema: { type: "string" } },
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
        ],
        responses: { "200": { description: "Paginated responses" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{formId}/responses/export": {
      get: {
        tags: ["responses"],
        summary: "Export responses as CSV",
        parameters: [{ name: "formId", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "CSV export data" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/{formId}/analytics": {
      get: {
        tags: ["analytics"],
        summary: "Get form analytics",
        parameters: [{ name: "formId", in: "path", required: true, schema: { type: "string" } }],
        responses: { "200": { description: "Analytics data" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/forms/stats": {
      get: {
        tags: ["analytics"],
        summary: "Get dashboard stats",
        responses: { "200": { description: "Dashboard stats" } },
        security: [{ cookieAuth: [] }],
      },
    },
    "/api/themes": {
      get: {
        tags: ["themes"],
        summary: "List all themes",
        responses: { "200": { description: "List of available themes" } },
      },
    },
    "/api/public/forms/{slug}": {
      get: {
        tags: ["public"],
        summary: "Get a published form by slug",
        description: "Fetches form details for public display. No authentication needed.",
        parameters: [
          { name: "slug", in: "path", required: true, schema: { type: "string" } },
          { name: "password", in: "query", schema: { type: "string" }, description: "For password-protected forms" },
        ],
        responses: {
          "200": { description: "Form with fields and theme" },
          "403": { description: "Form not available (unpublished, expired, limit reached)" },
          "404": { description: "Form not found" },
        },
      },
    },
    "/api/public/forms/{formId}/submit": {
      post: {
        tags: ["public"],
        summary: "Submit a response",
        description: "Submit answers to a published form. Rate limited.",
        parameters: [{ name: "formId", in: "path", required: true, schema: { type: "string" } }],
        requestBody: {
          content: { "application/json": { schema: { type: "object", properties: {
            answers: { type: "object", description: "Map of fieldId → answer value" },
            respondentEmail: { type: "string" },
          }, required: ["answers"] } } },
        },
        responses: {
          "201": { description: "Response submitted" },
          "400": { description: "Validation error" },
          "429": { description: "Rate limited" },
        },
      },
    },
    "/api/public/explore": {
      get: {
        tags: ["public"],
        summary: "Explore public forms",
        description: "Browse published PUBLIC forms. Rate limited.",
        parameters: [
          { name: "page", in: "query", schema: { type: "integer" } },
          { name: "limit", in: "query", schema: { type: "integer" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "Paginated public forms" } },
      },
    },
    "/api/login": {
      get: {
        tags: ["auth"],
        summary: "Initiate login flow",
        responses: { "302": { description: "Redirect to OIDC provider" } },
      },
    },
    "/api/auth/demo": {
      get: {
        tags: ["auth"],
        summary: "Sign in with the seeded demo account",
        responses: { "302": { description: "Sets a demo session cookie and redirects to the app" } },
      },
    },
    "/api/callback": {
      get: {
        tags: ["auth"],
        summary: "OIDC callback",
        responses: { "302": { description: "Redirect after authentication" } },
      },
    },
    "/api/auth/user": {
      get: {
        tags: ["auth"],
        summary: "Get current user",
        responses: { "200": { description: "Authenticated user info" } },
        security: [{ cookieAuth: [] }],
      },
    },
  },
  components: {
    securitySchemes: {
      cookieAuth: { type: "apiKey", in: "cookie", name: "formcraft_sid" },
    },
  },
};

app.use(
  ["/docs", "/api/docs"],
  apiReference({
    spec: { content: openApiSpec as any },
    theme: "purple",
  })
);

app.use(
  "/trpc",
  createExpressMiddleware({
    router: appRouter,
    createContext,
  })
);

// ─── Routes ─────────────────────────────────────────────────────────────────
app.use("/api", router);

export default app;
