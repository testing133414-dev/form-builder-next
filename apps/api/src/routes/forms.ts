import { Router, type IRouter } from "express";
import { db } from "@formcraft/db";
import { formsTable, fieldsTable, responsesTable, themesTable, usersTable } from "@formcraft/db";
import { eq, and, desc, count, ilike, or, sql } from "drizzle-orm";
import {
  ListFormsQueryParams,
  CreateFormBody,
  UpdateFormBody,
  UpdateFormParams,
  DeleteFormParams,
  PublishFormParams,
  PublishFormBody,
  UnpublishFormParams,
  CloneFormParams,
  GetFormParams,
  GetDashboardStatsResponse,
} from "@formcraft/schemas";
import { nanoid } from "nanoid";
import { sendFormPublishedEmail } from "@formcraft/email";
import { hashPassword } from "../lib/password";

const router: IRouter = Router();

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
  return `${base}-${nanoid(6)}`;
}

async function getFormWithMeta(id: string, userId: string) {
  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, id), eq(formsTable.userId, userId)));
  if (!form) return null;

  const [theme] = form.themeId
    ? await db.select().from(themesTable).where(eq(themesTable.id, form.themeId))
    : [null];

  const [{ cnt }] = await db
    .select({ cnt: count() })
    .from(responsesTable)
    .where(eq(responsesTable.formId, id));

  return { ...form, theme: theme ?? null, responseCount: Number(cnt) };
}

// GET /api/forms/stats — dashboard stats
router.get("/forms/stats", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const formRows = await db
    .select()
    .from(formsTable)
    .where(eq(formsTable.userId, userId));

  const totalForms = formRows.length;
  const publishedForms = formRows.filter((f) => f.status === "PUBLISHED").length;
  const draftForms = formRows.filter((f) => f.status === "DRAFT").length;

  const formIds = formRows.map((f) => f.id);
  let totalResponses = 0;
  let completionRate = 0;
  let responsesThisWeek = 0;

  if (formIds.length > 0) {
    const [{ cnt }] = await db
      .select({ cnt: count() })
      .from(responsesTable)
      .where(sql`${responsesTable.formId} = ANY(${sql.raw(`ARRAY[${formIds.map((id) => `'${id}'`).join(",")}]::text[]`)})`)
    totalResponses = Number(cnt);

    const [{ completedCnt }] = await db
      .select({ completedCnt: count() })
      .from(responsesTable)
      .where(
        and(
          sql`${responsesTable.formId} = ANY(${sql.raw(`ARRAY[${formIds.map((id) => `'${id}'`).join(",")}]::text[]`)})`,
          eq(responsesTable.isComplete, true)
        )
      );
    completionRate = totalResponses > 0 ? Math.round((Number(completedCnt) / totalResponses) * 100) : 0;

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const [{ weekCnt }] = await db
      .select({ weekCnt: count() })
      .from(responsesTable)
      .where(
        and(
          sql`${responsesTable.formId} = ANY(${sql.raw(`ARRAY[${formIds.map((id) => `'${id}'`).join(",")}]::text[]`)})`,
          sql`${responsesTable.createdAt} >= ${weekAgo.toISOString()}`
        )
      );
    responsesThisWeek = Number(weekCnt);
  }

  res.json(
    GetDashboardStatsResponse.parse({
      totalForms,
      totalResponses,
      publishedForms,
      draftForms,
      completionRate,
      responsesThisWeek,
    })
  );
});

// GET /api/forms
router.get("/forms", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const parsed = ListFormsQueryParams.safeParse(req.query);
  const page = parsed.success ? (parsed.data.page ?? 1) : 1;
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const status = parsed.success ? parsed.data.status : undefined;
  const search = parsed.success ? parsed.data.search : undefined;

  const conditions = [eq(formsTable.userId, userId)];
  if (status) conditions.push(eq(formsTable.status, status as any));
  if (search) {
    conditions.push(ilike(formsTable.title, `%${search}%`));
  }

  const offset = (page - 1) * limit;
  const rows = await db
    .select()
    .from(formsTable)
    .where(and(...conditions))
    .orderBy(desc(formsTable.updatedAt))
    .limit(limit)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count() })
    .from(formsTable)
    .where(and(...conditions));

  const forms = await Promise.all(
    rows.map(async (form) => {
      const [theme] = form.themeId
        ? await db.select().from(themesTable).where(eq(themesTable.id, form.themeId))
        : [null];
      const [{ cnt }] = await db
        .select({ cnt: count() })
        .from(responsesTable)
        .where(eq(responsesTable.formId, form.id));
      return { ...form, theme: theme ?? null, responseCount: Number(cnt) };
    })
  );

  res.json({ forms, total: Number(total), page, limit });
});

// POST /api/forms
router.post("/forms", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const parsed = CreateFormBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const slug = generateSlug(parsed.data.title);
  const [form] = await db
    .insert(formsTable)
    .values({
      slug,
      title: parsed.data.title,
      description: parsed.data.description,
      themeId: parsed.data.themeId,
      visibility: (parsed.data.visibility as any) ?? "PUBLIC",
      userId,
    })
    .returning();

  const formMeta = await getFormWithMeta(form.id, userId);
  res.status(201).json(formMeta);
});

// GET /api/forms/:id
router.get("/forms/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = GetFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.id), eq(formsTable.userId, userId)));

  if (!form) {
    res.status(404).json({ error: "Form not found" });
    return;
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

  res.json({ ...form, theme: theme ?? null, fields, responseCount: Number(cnt) });
});

// PATCH /api/forms/:id
router.patch("/forms/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = UpdateFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const parsed = UpdateFormBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.id), eq(formsTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  await db
    .update(formsTable)
    .set({ ...parsed.data, themeId: parsed.data.themeId === undefined ? existing.themeId : parsed.data.themeId } as any)
    .where(eq(formsTable.id, params.data.id));

  const updated = await getFormWithMeta(params.data.id, userId);
  res.json(updated);
});

// DELETE /api/forms/:id
router.delete("/forms/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = DeleteFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.id), eq(formsTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  await db.delete(formsTable).where(eq(formsTable.id, params.data.id));
  res.sendStatus(204);
});

// POST /api/forms/:id/publish
router.post("/forms/:id/publish", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = PublishFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const parsed = PublishFormBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.id), eq(formsTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  await db
    .update(formsTable)
    .set({
      status: "PUBLISHED",
      publishedAt: new Date(),
      ...(parsed.data.confirmationMessage != null && { confirmationMessage: parsed.data.confirmationMessage }),
      ...(parsed.data.redirectUrl != null && { redirectUrl: parsed.data.redirectUrl }),
      ...(parsed.data.responseLimit != null && { responseLimit: parsed.data.responseLimit }),
      ...(parsed.data.expiresAt != null && { expiresAt: new Date(parsed.data.expiresAt) }),
      ...(parsed.data.visibility != null && { visibility: parsed.data.visibility as any }),
      ...(parsed.data.isPasswordProtected != null && { isPasswordProtected: parsed.data.isPasswordProtected }),
      ...(parsed.data.password != null && { password: hashPassword(parsed.data.password) }),
      ...(parsed.data.isPasswordProtected === false && { password: null }),
    })
    .where(eq(formsTable.id, params.data.id));

  const updated = await getFormWithMeta(params.data.id, userId);
  res.json(updated);

  // Fire-and-forget: notify creator
  (async () => {
    try {
      const [creator] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
      if (creator?.email) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const slug = updated?.slug || params.data.id;
        await sendFormPublishedEmail({
          creatorEmail: creator.email,
          creatorName: creator.firstName || "Creator",
          formTitle: updated?.title || "Your form",
          formUrl: `${appUrl}/f/${slug}`,
        });
      }
    } catch {}
  })();
});

// POST /api/forms/:id/unpublish
router.post("/forms/:id/unpublish", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = UnpublishFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [existing] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.id), eq(formsTable.userId, userId)));

  if (!existing) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  await db
    .update(formsTable)
    .set({ status: "DRAFT" })
    .where(eq(formsTable.id, params.data.id));

  const updated = await getFormWithMeta(params.data.id, userId);
  res.json(updated);
});

// POST /api/forms/:id/clone
router.post("/forms/:id/clone", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = CloneFormParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [source] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.id), eq(formsTable.userId, userId)));

  if (!source) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  const sourceFields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, source.id))
    .orderBy(fieldsTable.order);

  const newSlug = generateSlug(`${source.title} copy`);
  const [newForm] = await db
    .insert(formsTable)
    .values({
      slug: newSlug,
      title: `${source.title} (Copy)`,
      description: source.description,
      themeId: source.themeId,
      visibility: source.visibility,
      userId,
      status: "DRAFT",
      showProgressBar: source.showProgressBar,
      allowMultipleResponses: source.allowMultipleResponses,
      confirmationMessage: source.confirmationMessage,
    })
    .returning();

  const newFields =
    sourceFields.length > 0
      ? await db
          .insert(fieldsTable)
          .values(
            sourceFields.map((f) => ({
              formId: newForm.id,
              type: f.type,
              label: f.label,
              placeholder: f.placeholder,
              helpText: f.helpText,
              isRequired: f.isRequired,
              order: f.order,
              config: f.config ?? {},
              validations: f.validations ?? {},
              conditionalLogic: f.conditionalLogic,
            }))
          )
          .returning()
      : [];

  const [theme] = newForm.themeId
    ? await db.select().from(themesTable).where(eq(themesTable.id, newForm.themeId))
    : [null];

  res.status(201).json({
    ...newForm,
    theme: theme ?? null,
    fields: newFields,
    responseCount: 0,
  });
});

export default router;

