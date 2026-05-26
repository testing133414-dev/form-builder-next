import { Router, type IRouter } from "express";
import { db } from "@formcraft/db";
import { formsTable, responsesTable, answersTable, fieldsTable } from "@formcraft/db";
import { eq, and, desc, count } from "drizzle-orm";
import {
  GetFormResponsesParams,
  GetFormResponsesResponse,
  ExportResponsesCsvParams,
} from "@formcraft/schemas";

const router: IRouter = Router();

// GET /api/forms/:formId/responses
router.get("/forms/:formId/responses", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = GetFormResponsesParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid formId" });
    return;
  }

  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.formId), eq(formsTable.userId, userId)));

  if (!form) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  const page = parseInt(String(req.query.page ?? "1"), 10);
  const limit = parseInt(String(req.query.limit ?? "20"), 10);
  const offset = (page - 1) * limit;

  const rows = await db
    .select()
    .from(responsesTable)
    .where(eq(responsesTable.formId, params.data.formId))
    .orderBy(desc(responsesTable.createdAt))
    .limit(limit)
    .offset(offset);

  const [{ total }] = await db
    .select({ total: count() })
    .from(responsesTable)
    .where(eq(responsesTable.formId, params.data.formId));

  const responses = await Promise.all(
    rows.map(async (r) => {
      const answers = await db
        .select()
        .from(answersTable)
        .where(eq(answersTable.responseId, r.id));
      return { ...r, answers };
    })
  );

  res.json(GetFormResponsesResponse.parse({ responses, total: Number(total), page, limit }));
});

// GET /api/forms/:formId/responses/export
router.get("/forms/:formId/responses/export", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = ExportResponsesCsvParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid formId" });
    return;
  }

  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, params.data.formId), eq(formsTable.userId, userId)));

  if (!form) {
    res.status(404).json({ error: "Form not found" });
    return;
  }

  const fields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, params.data.formId))
    .orderBy(fieldsTable.order);

  const responses = await db
    .select()
    .from(responsesTable)
    .where(eq(responsesTable.formId, params.data.formId))
    .orderBy(desc(responsesTable.createdAt));

  const headers = ["Response ID", "Submitted At", "Email", "Completed", ...fields.map((f) => f.label)];
  const rows = await Promise.all(
    responses.map(async (r) => {
      const answers = await db
        .select()
        .from(answersTable)
        .where(eq(answersTable.responseId, r.id));

      const answerMap: Record<string, string> = {};
      for (const a of answers) {
        const val = a.value;
        answerMap[a.fieldId] = Array.isArray(val) ? val.join(", ") : String(val ?? "");
      }

      return [
        r.id,
        r.createdAt.toISOString(),
        r.respondentEmail ?? "",
        r.isComplete ? "Yes" : "No",
        ...fields.map((f) => answerMap[f.id] ?? ""),
      ];
    })
  );

  const csvLines = [headers, ...rows].map((row) =>
    row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
  );
  const csv = csvLines.join("\n");
  const filename = `${form.slug}-responses-${new Date().toISOString().slice(0, 10)}.csv`;

  res.json({ csv, filename });
});

export default router;

