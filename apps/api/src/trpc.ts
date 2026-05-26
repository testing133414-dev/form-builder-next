import { initTRPC, TRPCError } from "@trpc/server";
import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import { z } from "zod";
import { nanoid } from "nanoid";
import { and, count, desc, eq, ilike, inArray, sql } from "drizzle-orm";
import {
  answersTable,
  db,
  fieldsTable,
  formsTable,
  responsesTable,
  themesTable,
  usersTable,
} from "@formcraft/db";
import {
  CreateFieldBody,
  CreateFormBody,
  ExplorePublicFormsQueryParams,
  ListFormsQueryParams,
  PublishFormBody,
  ReorderFieldsBody,
  SubmitResponseBody,
  UpdateFieldBody,
  UpdateFormBody,
} from "@formcraft/schemas";
import { sendConfirmationEmail, sendFormPublishedEmail, sendNewResponseEmail } from "@formcraft/email";
import { hashPassword, verifyPassword } from "./lib/password";
import { validateResponseAnswers } from "./lib/response-validation";

const publicSubmitAttempts = new Map<string, { count: number; resetAt: number }>();
const PUBLIC_SUBMIT_WINDOW_MS = 10 * 60 * 1000;
const PUBLIC_SUBMIT_LIMIT = 5;

export function createContext({ req, res }: CreateExpressContextOptions) {
  return { req, res, user: req.user };
}

type Context = ReturnType<typeof createContext>;

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;
export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.req.isAuthenticated()) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in to continue" });
  }

  return next({
    ctx: {
      ...ctx,
      user: ctx.req.user,
    },
  });
});

function generateSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  return `${base || "form"}-${nanoid(6)}`;
}

async function getTheme(themeId: string | null) {
  if (!themeId) return null;
  const [theme] = await db.select().from(themesTable).where(eq(themesTable.id, themeId));
  return theme ?? null;
}

async function getResponseCount(formId: string) {
  const [{ total }] = await db
    .select({ total: count() })
    .from(responsesTable)
    .where(eq(responsesTable.formId, formId));
  return Number(total);
}

async function getOwnedForm(formId: string, userId: string) {
  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, formId), eq(formsTable.userId, userId)));

  if (!form) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
  }

  return form;
}

async function formWithMeta(formId: string, userId: string) {
  const form = await getOwnedForm(formId, userId);
  return {
    ...form,
    theme: await getTheme(form.themeId),
    responseCount: await getResponseCount(form.id),
  };
}

async function formWithFields(formId: string, userId: string) {
  const form = await getOwnedForm(formId, userId);
  const formFields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, form.id))
    .orderBy(fieldsTable.order);

  return {
    ...form,
    theme: await getTheme(form.themeId),
    fields: formFields,
    responseCount: await getResponseCount(form.id),
  };
}

async function assertPublicFormAvailability(formId: string) {
  const [form] = await db.select().from(formsTable).where(eq(formsTable.id, formId));

  if (!form) throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
  if (form.status !== "PUBLISHED") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Form is not accepting responses" });
  }
  if (form.expiresAt && new Date(form.expiresAt) < new Date()) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Form has expired" });
  }
  if (form.responseLimit && (await getResponseCount(form.id)) >= form.responseLimit) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Form has reached its response limit" });
  }

  return form;
}

function enforcePublicSubmitLimit(ctx: Context, formId: string) {
  const forwardedFor = ctx.req.headers["x-forwarded-for"];
  const ip = Array.isArray(forwardedFor)
    ? forwardedFor[0]
    : forwardedFor?.split(",")[0]?.trim() || ctx.req.ip || "anonymous";
  const key = `${ip}:${formId}`;
  const now = Date.now();
  const current = publicSubmitAttempts.get(key);

  if (!current || current.resetAt <= now) {
    publicSubmitAttempts.set(key, { count: 1, resetAt: now + PUBLIC_SUBMIT_WINDOW_MS });
    return;
  }

  if (current.count >= PUBLIC_SUBMIT_LIMIT) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `Rate limit exceeded. Try again in ${Math.ceil((current.resetAt - now) / 1000)}s`,
    });
  }

  current.count += 1;
  publicSubmitAttempts.set(key, current);
}

async function analyticsForForm(formId: string) {
  const totalResponses = await getResponseCount(formId);

  const [{ completed }] = await db
    .select({ completed: count() })
    .from(responsesTable)
    .where(and(eq(responsesTable.formId, formId), eq(responsesTable.isComplete, true)));

  const completionRate =
    totalResponses > 0 ? Math.round((Number(completed) / totalResponses) * 100) : 0;

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const [{ weekCnt }] = await db
    .select({ weekCnt: count() })
    .from(responsesTable)
    .where(and(eq(responsesTable.formId, formId), sql`${responsesTable.createdAt} >= ${weekAgo}`));

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const byDayRows = await db
    .select({
      date: sql<string>`DATE(${responsesTable.createdAt})::text`,
      count: count(),
    })
    .from(responsesTable)
    .where(and(eq(responsesTable.formId, formId), sql`${responsesTable.createdAt} >= ${thirtyDaysAgo}`))
    .groupBy(sql`DATE(${responsesTable.createdAt})`)
    .orderBy(sql`DATE(${responsesTable.createdAt})`);

  const formFields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, formId))
    .orderBy(fieldsTable.order);

  const fieldStats = await Promise.all(
    formFields.map(async (field) => {
      const [{ total }] = await db
        .select({ total: count() })
        .from(answersTable)
        .where(eq(answersTable.fieldId, field.id));

      const rows = await db
        .select({ value: answersTable.value })
        .from(answersTable)
        .where(eq(answersTable.fieldId, field.id))
        .limit(500);

      const valueCounts: Record<string, number> = {};
      let numericSum = 0;
      let numericCount = 0;

      for (const row of rows) {
        const values = Array.isArray(row.value) ? row.value : [row.value];
        for (const value of values) {
          const key = String(value ?? "");
          valueCounts[key] = (valueCounts[key] ?? 0) + 1;
          const numberValue = Number(key);
          if (Number.isFinite(numberValue)) {
            numericSum += numberValue;
            numericCount++;
          }
        }
      }

      return {
        fieldId: field.id,
        fieldLabel: field.label,
        fieldType: field.type,
        totalAnswers: Number(total),
        topAnswers: Object.entries(valueCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 10)
          .map(([value, answerCount]) => ({ value, count: answerCount })),
        average: numericCount > 0 ? Math.round((numericSum / numericCount) * 10) / 10 : null,
      };
    }),
  );

  return {
    totalResponses,
    completionRate,
    avgCompletionTimeMinutes: null,
    responsesThisWeek: Number(weekCnt),
    responsesByDay: byDayRows.map((row) => ({ date: row.date, count: Number(row.count) })),
    fieldStats,
  };
}

export const appRouter = router({
  health: publicProcedure.query(() => ({ status: "ok" })),

  auth: router({
    me: publicProcedure.query(({ ctx }) => ({ user: ctx.req.isAuthenticated() ? ctx.req.user : null })),
  }),

  themes: router({
    list: publicProcedure.query(() => db.select().from(themesTable).orderBy(themesTable.category, themesTable.name)),
  }),

  forms: router({
    stats: protectedProcedure.query(async ({ ctx }) => {
      const formRows = await db.select().from(formsTable).where(eq(formsTable.userId, ctx.user.id));
      const formIds = formRows.map((form) => form.id);
      const totalForms = formRows.length;
      const publishedForms = formRows.filter((form) => form.status === "PUBLISHED").length;
      const draftForms = formRows.filter((form) => form.status === "DRAFT").length;

      if (formIds.length === 0) {
        return { totalForms, totalResponses: 0, publishedForms, draftForms, completionRate: 0, responsesThisWeek: 0 };
      }

      const [{ total }] = await db
        .select({ total: count() })
        .from(responsesTable)
        .where(inArray(responsesTable.formId, formIds));

      const [{ completed }] = await db
        .select({ completed: count() })
        .from(responsesTable)
        .where(and(inArray(responsesTable.formId, formIds), eq(responsesTable.isComplete, true)));

      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const [{ weekCnt }] = await db
        .select({ weekCnt: count() })
        .from(responsesTable)
        .where(and(inArray(responsesTable.formId, formIds), sql`${responsesTable.createdAt} >= ${weekAgo}`));

      const totalResponses = Number(total);
      return {
        totalForms,
        totalResponses,
        publishedForms,
        draftForms,
        completionRate: totalResponses > 0 ? Math.round((Number(completed) / totalResponses) * 100) : 0,
        responsesThisWeek: Number(weekCnt),
      };
    }),

    list: protectedProcedure.input(ListFormsQueryParams).query(async ({ ctx, input }) => {
      const conditions = [eq(formsTable.userId, ctx.user.id)];
      if (input.status) conditions.push(eq(formsTable.status, input.status));
      if (input.search) conditions.push(ilike(formsTable.title, `%${input.search}%`));

      const rows = await db
        .select()
        .from(formsTable)
        .where(and(...conditions))
        .orderBy(desc(formsTable.updatedAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);

      const [{ total }] = await db.select({ total: count() }).from(formsTable).where(and(...conditions));

      const forms = await Promise.all(
        rows.map(async (form) => ({
          ...form,
          theme: await getTheme(form.themeId),
          responseCount: await getResponseCount(form.id),
        })),
      );

      return { forms, total: Number(total), page: input.page, limit: input.limit };
    }),

    create: protectedProcedure.input(CreateFormBody).mutation(async ({ ctx, input }) => {
      const [form] = await db
        .insert(formsTable)
        .values({
          slug: generateSlug(input.title),
          title: input.title,
          description: input.description,
          themeId: input.themeId,
          visibility: input.visibility,
          userId: ctx.user.id,
        })
        .returning();

      return formWithMeta(form.id, ctx.user.id);
    }),

    get: protectedProcedure.input(z.object({ id: z.string() })).query(({ ctx, input }) => {
      return formWithFields(input.id, ctx.user.id);
    }),

    update: protectedProcedure
      .input(z.object({ id: z.string(), data: UpdateFormBody }))
      .mutation(async ({ ctx, input }) => {
        await getOwnedForm(input.id, ctx.user.id);
        await db.update(formsTable).set(input.data).where(eq(formsTable.id, input.id));
        return formWithMeta(input.id, ctx.user.id);
      }),

    publish: protectedProcedure
      .input(z.object({ id: z.string(), data: PublishFormBody.default({}) }))
      .mutation(async ({ ctx, input }) => {
        await getOwnedForm(input.id, ctx.user.id);
        const data = input.data;
        await db
          .update(formsTable)
          .set({
            status: "PUBLISHED",
            publishedAt: new Date(),
            ...(data.confirmationMessage != null && { confirmationMessage: data.confirmationMessage }),
            ...(data.redirectUrl != null && { redirectUrl: data.redirectUrl }),
            ...(data.responseLimit != null && { responseLimit: data.responseLimit }),
            ...(data.expiresAt != null && { expiresAt: new Date(data.expiresAt) }),
            ...(data.visibility != null && { visibility: data.visibility }),
            ...(data.isPasswordProtected != null && { isPasswordProtected: data.isPasswordProtected }),
            ...(data.password != null && { password: hashPassword(data.password) }),
            ...(data.isPasswordProtected === false && { password: null }),
          })
          .where(eq(formsTable.id, input.id));

        const updated = await formWithMeta(input.id, ctx.user.id);
        void db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, ctx.user.id))
          .then(([creator]) => {
            if (!creator?.email) return;
            const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
            return sendFormPublishedEmail({
              creatorEmail: creator.email,
              creatorName: creator.firstName || "Creator",
              formTitle: updated.title,
              formUrl: `${appUrl}/f/${updated.slug}`,
            });
          })
          .catch(() => undefined);
        return updated;
      }),

    unpublish: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      await getOwnedForm(input.id, ctx.user.id);
      await db.update(formsTable).set({ status: "DRAFT" }).where(eq(formsTable.id, input.id));
      return formWithMeta(input.id, ctx.user.id);
    }),

    delete: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      await getOwnedForm(input.id, ctx.user.id);
      await db.delete(formsTable).where(eq(formsTable.id, input.id));
      return { id: input.id };
    }),

    clone: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      const source = await getOwnedForm(input.id, ctx.user.id);
      const sourceFields = await db
        .select()
        .from(fieldsTable)
        .where(eq(fieldsTable.formId, source.id))
        .orderBy(fieldsTable.order);

      const [newForm] = await db
        .insert(formsTable)
        .values({
          slug: generateSlug(`${source.title} copy`),
          title: `${source.title} (Copy)`,
          description: source.description,
          themeId: source.themeId,
          visibility: source.visibility,
          userId: ctx.user.id,
          status: "DRAFT",
          showProgressBar: source.showProgressBar,
          allowMultipleResponses: source.allowMultipleResponses,
          confirmationMessage: source.confirmationMessage,
        })
        .returning();

      if (sourceFields.length > 0) {
        await db.insert(fieldsTable).values(
          sourceFields.map((field) => ({
            formId: newForm.id,
            type: field.type,
            label: field.label,
            placeholder: field.placeholder,
            helpText: field.helpText,
            isRequired: field.isRequired,
            order: field.order,
            config: field.config ?? {},
            validations: field.validations ?? {},
            conditionalLogic: field.conditionalLogic,
          })),
        );
      }

      return formWithFields(newForm.id, ctx.user.id);
    }),
  }),

  fields: router({
    create: protectedProcedure
      .input(z.object({ formId: z.string(), data: CreateFieldBody }))
      .mutation(async ({ ctx, input }) => {
        await getOwnedForm(input.formId, ctx.user.id);
        const [field] = await db
          .insert(fieldsTable)
          .values({ ...input.data, formId: input.formId })
          .returning();
        return field;
      }),

    reorder: protectedProcedure
      .input(z.object({ formId: z.string(), data: ReorderFieldsBody }))
      .mutation(async ({ ctx, input }) => {
        await getOwnedForm(input.formId, ctx.user.id);
        await Promise.all(
          input.data.fieldIds.map((fieldId, order) =>
            db
              .update(fieldsTable)
              .set({ order })
              .where(and(eq(fieldsTable.id, fieldId), eq(fieldsTable.formId, input.formId))),
          ),
        );
        return db
          .select()
          .from(fieldsTable)
          .where(eq(fieldsTable.formId, input.formId))
          .orderBy(fieldsTable.order);
      }),

    update: protectedProcedure
      .input(z.object({ id: z.string(), data: UpdateFieldBody }))
      .mutation(async ({ ctx, input }) => {
        const [field] = await db.select().from(fieldsTable).where(eq(fieldsTable.id, input.id));
        if (!field) throw new TRPCError({ code: "NOT_FOUND", message: "Field not found" });
        await getOwnedForm(field.formId, ctx.user.id);
        const [updated] = await db
          .update(fieldsTable)
          .set(input.data)
          .where(eq(fieldsTable.id, input.id))
          .returning();
        return updated;
      }),

    delete: protectedProcedure.input(z.object({ id: z.string() })).mutation(async ({ ctx, input }) => {
      const [field] = await db.select().from(fieldsTable).where(eq(fieldsTable.id, input.id));
      if (!field) throw new TRPCError({ code: "NOT_FOUND", message: "Field not found" });
      await getOwnedForm(field.formId, ctx.user.id);
      await db.delete(fieldsTable).where(eq(fieldsTable.id, input.id));
      return { id: input.id };
    }),
  }),

  responses: router({
    list: protectedProcedure
      .input(z.object({ formId: z.string(), page: z.number().default(1), limit: z.number().default(20) }))
      .query(async ({ ctx, input }) => {
        await getOwnedForm(input.formId, ctx.user.id);
        const rows = await db
          .select()
          .from(responsesTable)
          .where(eq(responsesTable.formId, input.formId))
          .orderBy(desc(responsesTable.createdAt))
          .limit(input.limit)
          .offset((input.page - 1) * input.limit);
        const [{ total }] = await db
          .select({ total: count() })
          .from(responsesTable)
          .where(eq(responsesTable.formId, input.formId));
        const responses = await Promise.all(
          rows.map(async (response) => ({
            ...response,
            answers: await db.select().from(answersTable).where(eq(answersTable.responseId, response.id)),
          })),
        );
        return { responses, total: Number(total), page: input.page, limit: input.limit };
      }),

    exportCsv: protectedProcedure.input(z.object({ formId: z.string() })).query(async ({ ctx, input }) => {
      const form = await getOwnedForm(input.formId, ctx.user.id);
      const formFields = await db
        .select()
        .from(fieldsTable)
        .where(eq(fieldsTable.formId, input.formId))
        .orderBy(fieldsTable.order);
      const formResponses = await db
        .select()
        .from(responsesTable)
        .where(eq(responsesTable.formId, input.formId))
        .orderBy(desc(responsesTable.createdAt));

      const rows = await Promise.all(
        formResponses.map(async (response) => {
          const responseAnswers = await db
            .select()
            .from(answersTable)
            .where(eq(answersTable.responseId, response.id));
          const answerMap = Object.fromEntries(
            responseAnswers.map((answer) => [
              answer.fieldId,
              Array.isArray(answer.value) ? answer.value.join(", ") : String(answer.value ?? ""),
            ]),
          );
          return [
            response.id,
            response.createdAt.toISOString(),
            response.respondentEmail ?? "",
            response.isComplete ? "Yes" : "No",
            ...formFields.map((field) => answerMap[field.id] ?? ""),
          ];
        }),
      );

      const csv = [["Response ID", "Submitted At", "Email", "Completed", ...formFields.map((field) => field.label)], ...rows]
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");

      return { csv, filename: `${form.slug}-responses-${new Date().toISOString().slice(0, 10)}.csv` };
    }),
  }),

  analytics: router({
    get: protectedProcedure.input(z.object({ formId: z.string() })).query(async ({ ctx, input }) => {
      await getOwnedForm(input.formId, ctx.user.id);
      return analyticsForForm(input.formId);
    }),
  }),

  publicForms: router({
    form: publicProcedure
      .input(z.object({ slug: z.string(), password: z.string().optional() }))
      .query(async ({ input }) => {
        const [form] = await db.select().from(formsTable).where(eq(formsTable.slug, input.slug));
        if (!form) throw new TRPCError({ code: "NOT_FOUND", message: "Form not found" });
        if (form.status !== "PUBLISHED") {
          throw new TRPCError({ code: "FORBIDDEN", message: "This form is not available" });
        }
        if (form.expiresAt && new Date(form.expiresAt) < new Date()) {
          throw new TRPCError({ code: "FORBIDDEN", message: "This form has expired" });
        }
        if (form.responseLimit && (await getResponseCount(form.id)) >= form.responseLimit) {
          throw new TRPCError({ code: "FORBIDDEN", message: "This form has reached its response limit" });
        }

        const theme = await getTheme(form.themeId);
        if (form.isPasswordProtected && form.password && !verifyPassword(input.password ?? "", form.password)) {
          return {
            ...form,
            theme,
            fields: [],
            responseCount: 0,
            passwordRequired: true,
          };
        }

        const formFields = await db
          .select()
          .from(fieldsTable)
          .where(eq(fieldsTable.formId, form.id))
          .orderBy(fieldsTable.order);
        return {
          ...form,
          theme,
          fields: formFields,
          responseCount: await getResponseCount(form.id),
          passwordRequired: false,
        };
      }),

    explore: publicProcedure.input(ExplorePublicFormsQueryParams).query(async ({ input }) => {
      const conditions = [eq(formsTable.status, "PUBLISHED"), eq(formsTable.visibility, "PUBLIC")];
      if (input.search) conditions.push(ilike(formsTable.title, `%${input.search}%`));

      const rows = await db
        .select()
        .from(formsTable)
        .where(and(...conditions))
        .orderBy(desc(formsTable.publishedAt))
        .limit(input.limit)
        .offset((input.page - 1) * input.limit);
      const [{ total }] = await db.select({ total: count() }).from(formsTable).where(and(...conditions));

      const forms = await Promise.all(
        rows.map(async (form) => {
          const [{ fieldCount }] = await db
            .select({ fieldCount: count() })
            .from(fieldsTable)
            .where(eq(fieldsTable.formId, form.id));
          return {
            id: form.id,
            slug: form.slug,
            title: form.title,
            description: form.description,
            visibility: form.visibility,
            theme: await getTheme(form.themeId),
            responseCount: await getResponseCount(form.id),
            fieldCount: Number(fieldCount),
            createdAt: form.createdAt,
          };
        }),
      );
      return { forms, total: Number(total), page: input.page, limit: input.limit };
    }),

    submitResponse: publicProcedure
      .input(z.object({ formId: z.string() }).merge(SubmitResponseBody))
      .mutation(async ({ ctx, input }) => {
        enforcePublicSubmitLimit(ctx, input.formId);
        const form = await assertPublicFormAvailability(input.formId);
        const formFields = await db.select().from(fieldsTable).where(eq(fieldsTable.formId, form.id));
        const validated = validateResponseAnswers(formFields, input.answers);
        if (!validated.success) {
          throw new TRPCError({ code: "BAD_REQUEST", message: validated.error });
        }

        const [response] = await db
          .insert(responsesTable)
          .values({
            formId: form.id,
            respondentEmail: input.respondentEmail,
            ipAddress: ctx.req.ip ?? null,
            userAgent: ctx.req.headers["user-agent"] ?? null,
            isComplete: true,
            completedAt: new Date(),
            metadata: {},
          })
          .returning();

        const answers = Object.entries(validated.data as Record<string, unknown>).filter(([, value]) => value != null);
        if (answers.length > 0) {
          await db.insert(answersTable).values(
            answers.map(([fieldId, value]) => ({
              responseId: response.id,
              fieldId,
              value,
            })),
          );
        }

        void db
          .select()
          .from(usersTable)
          .where(eq(usersTable.id, form.userId))
          .then(async ([creator]) => {
            if (creator?.email) {
              await sendNewResponseEmail({
                creatorEmail: creator.email,
                creatorName: creator.firstName || "Creator",
                formTitle: form.title,
                responseCount: await getResponseCount(form.id),
                dashboardUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/forms/${form.id}/responses`,
              });
            }
            if (input.respondentEmail) {
              await sendConfirmationEmail({
                respondentEmail: input.respondentEmail,
                formTitle: form.title,
                answers: answers.map(([fieldId, value]) => ({
                  label: formFields.find((field) => field.id === fieldId)?.label || fieldId,
                  value: Array.isArray(value) ? value.join(", ") : String(value ?? ""),
                })),
              });
            }
          })
          .catch(() => undefined);

        return {
          success: true,
          responseId: response.id,
          confirmationMessage: form.confirmationMessage ?? null,
          redirectUrl: form.redirectUrl ?? null,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
