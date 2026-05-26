import { Router, type IRouter } from "express";
import { db } from "@formcraft/db";
import { formsTable, fieldsTable, responsesTable, answersTable, themesTable, usersTable } from "@formcraft/db";
import { eq, and, count, desc, ilike, sql } from "drizzle-orm";
import {
  FetchPublicFormParams,
  SubmitResponseParams,
  SubmitResponseBody,
  ExplorePublicFormsQueryParams,
} from "@formcraft/schemas";
import { sendNewResponseEmail, sendConfirmationEmail } from "@formcraft/email";
import { verifyPassword } from "../lib/password";
import { validateResponseAnswers } from "../lib/response-validation";

const router: IRouter = Router();

// GET /api/public/forms/:slug
router.get("/public/forms/:slug", async (req, res): Promise<void> => {
  const params = FetchPublicFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid slug" });
    return;
  }

  const [form] = await db
    .select()
    .from(formsTable)
    .where(eq(formsTable.slug, params.data.slug));

  if (!form) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  if (form.status !== "PUBLISHED") {
    res.status(403).json({ error: "This form is not available" });
    return;
  }

  if (form.expiresAt && new Date(form.expiresAt) < new Date()) {
    res.status(403).json({ error: `This form expired on ${new Date(form.expiresAt).toLocaleDateString()}` });
    return;
  }

  if (form.responseLimit) {
    const [{ cnt }] = await db
      .select({ cnt: count() })
      .from(responsesTable)
      .where(eq(responsesTable.formId, form.id));
    if (Number(cnt) >= form.responseLimit) {
      res.status(403).json({ error: "This form has reached its response limit" });
      return;
    }
  }

  // Password protection check
  if (form.isPasswordProtected && form.password) {
    const providedPassword = (req.query as any).password as string | undefined;
    if (!providedPassword || !verifyPassword(providedPassword, form.password)) {
      // Return form metadata WITHOUT fields — client shows password screen
      const [theme] = form.themeId
        ? await db.select().from(themesTable).where(eq(themesTable.id, form.themeId))
        : [null];
      res.json({
        id: form.id,
        slug: form.slug,
        title: form.title,
        description: form.description,
        status: form.status,
        visibility: form.visibility,
        showProgressBar: form.showProgressBar ?? true,
        confirmationMessage: form.confirmationMessage,
        redirectUrl: form.redirectUrl,
        theme: theme ?? null,
        fields: [],
        responseCount: 0,
        isPasswordProtected: true,
        passwordRequired: true,
      });
      return;
    }
  }

  const fields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, form.id))
    .orderBy(fieldsTable.order);

  const [theme] = form.themeId
    ? await db.select().from(themesTable).where(eq(themesTable.id, form.themeId))
    : [null];

  const [{ cnt }] = await db
    .select({ cnt: count() })
    .from(responsesTable)
    .where(eq(responsesTable.formId, form.id));

  res.json({
    id: form.id,
    slug: form.slug,
    title: form.title,
    description: form.description,
    status: form.status,
    visibility: form.visibility,
    showProgressBar: form.showProgressBar ?? true,
    confirmationMessage: form.confirmationMessage,
    redirectUrl: form.redirectUrl,
    theme: theme ?? null,
    fields,
    responseCount: Number(cnt),
    isPasswordProtected: form.isPasswordProtected ?? false,
    passwordRequired: false,
  });
});

// POST /api/public/forms/:formId/submit
router.post("/public/forms/:formId/submit", async (req, res): Promise<void> => {
  const params = SubmitResponseParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid formId" });
    return;
  }

  const parsed = SubmitResponseBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [form] = await db
    .select()
    .from(formsTable)
    .where(eq(formsTable.id, params.data.formId));

  if (!form) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  if (form.status !== "PUBLISHED") {
    res.status(403).json({ error: "Form is not accepting responses" });
    return;
  }

  if (form.expiresAt && new Date(form.expiresAt) < new Date()) {
    res.status(403).json({ error: "Form has expired" });
    return;
  }

  if (form.responseLimit) {
    const [{ cnt }] = await db
      .select({ cnt: count() })
      .from(responsesTable)
      .where(eq(responsesTable.formId, form.id));
    if (Number(cnt) >= form.responseLimit) {
      res.status(403).json({ error: "Form has reached its response limit" });
      return;
    }
  }

  const fields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, form.id));

  const validatedAnswers = validateResponseAnswers(fields, parsed.data.answers);
  if (!validatedAnswers.success) {
    res.status(400).json({ error: validatedAnswers.error });
    return;
  }

  const [response] = await db
    .insert(responsesTable)
    .values({
      formId: form.id,
      respondentEmail: parsed.data.respondentEmail,
      ipAddress: (req as any).ip ?? null,
      userAgent: req.headers["user-agent"] ?? null,
      isComplete: true,
      completedAt: new Date(),
      metadata: {},
    })
    .returning();

  const answers = validatedAnswers.data as Record<string, unknown>;
  const answerEntries = Object.entries(answers).filter(([fieldId]) =>
    fields.some((f) => f.id === fieldId)
  );

  if (answerEntries.length > 0) {
    await db.insert(answersTable).values(
      answerEntries.map(([fieldId, value]) => ({
        responseId: response.id,
        fieldId,
        value: value as any,
      }))
    );
  }

  res.status(201).json({
    success: true,
    responseId: response.id,
    confirmationMessage: form.confirmationMessage ?? null,
    redirectUrl: form.redirectUrl ?? null,
  });

  // ── Fire-and-forget email notifications (non-blocking) ──────────
  // 1. Notify the form creator
  (async () => {
    try {
      const [creator] = await db.select().from(usersTable).where(eq(usersTable.id, form.userId));
      if (creator?.email) {
        const [{ cnt }] = await db.select({ cnt: count() }).from(responsesTable).where(eq(responsesTable.formId, form.id));
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        await sendNewResponseEmail({
          creatorEmail: creator.email,
          creatorName: creator.firstName || "Creator",
          formTitle: form.title,
          responseCount: Number(cnt),
          dashboardUrl: `${appUrl}/forms/${form.id}/responses`,
        });
      }
    } catch {}
  })();

  // 2. Send confirmation email to respondent (if they provided email)
  if (parsed.data.respondentEmail) {
    (async () => {
      try {
        const answerSummary = answerEntries.map(([fieldId, value]) => {
          const field = fields.find((f) => f.id === fieldId);
          return {
            label: field?.label || fieldId,
            value: Array.isArray(value) ? value.join(", ") : String(value ?? ""),
          };
        });
        await sendConfirmationEmail({
          respondentEmail: parsed.data.respondentEmail!,
          formTitle: form.title,
          answers: answerSummary,
        });
      } catch {}
    })();
  }
});

// GET /api/public/explore
router.get("/public/explore", async (req, res): Promise<void> => {
  const parsed = ExplorePublicFormsQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 12) : 12;
  const search = parsed.success ? parsed.data.search : undefined;

  const offset = (page - 1) * limit;

  const conditions = [
    eq(formsTable.status, "PUBLISHED"),
    eq(formsTable.visibility, "PUBLIC"),
  ];
  if (search) {
    conditions.push(ilike(formsTable.title, `%${search}%`));
  }

  const rows = await db
    .select()
    .from(formsTable)
    .where(and(...conditions))
    .orderBy(desc(formsTable.publishedAt))
    .limit(limit)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count() })
    .from(formsTable)
    .where(and(...conditions));

  const forms = await Promise.all(
    rows.map(async (form) => {
      const [{ cnt }] = await db
        .select({ cnt: count() })
        .from(responsesTable)
        .where(eq(responsesTable.formId, form.id));
      const [{ fieldCount }] = await db
        .select({ fieldCount: count() })
        .from(fieldsTable)
        .where(eq(fieldsTable.formId, form.id));
      const [theme] = form.themeId
        ? await db.select().from(themesTable).where(eq(themesTable.id, form.themeId))
        : [null];
      return {
        id: form.id,
        slug: form.slug,
        title: form.title,
        description: form.description,
        visibility: form.visibility,
        theme: theme ?? null,
        responseCount: Number(cnt),
        fieldCount: Number(fieldCount),
        createdAt: form.createdAt,
      };
    })
  );

  res.json({ forms, total: Number(total), page, limit });
});

export default router;

