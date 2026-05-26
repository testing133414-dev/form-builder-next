import { Router, type IRouter } from "express";
import { db } from "@formcraft/db";
import { formsTable, responsesTable, answersTable, fieldsTable } from "@formcraft/db";
import { eq, and, count, sql } from "drizzle-orm";
import { LoadFormAnalyticsParams } from "@formcraft/schemas";

const router: IRouter = Router();

router.get("/forms/:formId/analytics", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = LoadFormAnalyticsParams.safeParse(req.params);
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

  const formId = params.data.formId;

  // Total responses
  const [{ total }] = await db
    .select({ total: count() })
    .from(responsesTable)
    .where(eq(responsesTable.formId, formId));
  const totalResponses = Number(total);

  // Completion rate
  const [{ completed }] = await db
    .select({ completed: count() })
    .from(responsesTable)
    .where(and(eq(responsesTable.formId, formId), eq(responsesTable.isComplete, true)));
  const completionRate = totalResponses > 0 ? Math.round((Number(completed) / totalResponses) * 100) : 0;

  // Responses this week
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const [{ weekCnt }] = await db
    .select({ weekCnt: count() })
    .from(responsesTable)
    .where(
      and(
        eq(responsesTable.formId, formId),
        sql`${responsesTable.createdAt} >= ${weekAgo.toISOString()}`
      )
    );
  const responsesThisWeek = Number(weekCnt);

  // Responses by day (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const byDayRows = await db
    .select({
      date: sql<string>`DATE(${responsesTable.createdAt})::text`,
      count: count(),
    })
    .from(responsesTable)
    .where(
      and(
        eq(responsesTable.formId, formId),
        sql`${responsesTable.createdAt} >= ${thirtyDaysAgo.toISOString()}`
      )
    )
    .groupBy(sql`DATE(${responsesTable.createdAt})`)
    .orderBy(sql`DATE(${responsesTable.createdAt})`);

  const responsesByDay = byDayRows.map((r) => ({
    date: r.date,
    count: Number(r.count),
  }));

  // Field stats
  const fields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, formId))
    .orderBy(fieldsTable.order);

  const fieldStats = await Promise.all(
    fields.map(async (field) => {
      const [{ total: fieldTotal }] = await db
        .select({ total: count() })
        .from(answersTable)
        .where(eq(answersTable.fieldId, field.id));

      const answers = await db
        .select({ value: answersTable.value })
        .from(answersTable)
        .where(eq(answersTable.fieldId, field.id))
        .limit(500);

      // Compute top answers
      const valueCounts: Record<string, number> = {};
      let numericSum = 0;
      let numericCount = 0;

      for (const a of answers) {
        const val = a.value;
        const vals = Array.isArray(val) ? val : [val];
        for (const v of vals) {
          const key = String(v ?? "");
          valueCounts[key] = (valueCounts[key] ?? 0) + 1;
          const num = parseFloat(key);
          if (!isNaN(num)) {
            numericSum += num;
            numericCount++;
          }
        }
      }

      const topAnswers = Object.entries(valueCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([value, count]) => ({ value, count }));

      const average = numericCount > 0 ? Math.round((numericSum / numericCount) * 10) / 10 : null;

      return {
        fieldId: field.id,
        fieldLabel: field.label,
        fieldType: field.type,
        totalAnswers: Number(fieldTotal),
        topAnswers,
        average,
      };
    })
  );

  res.json({
    totalResponses,
    completionRate,
    avgCompletionTimeMinutes: null,
    responsesThisWeek,
    responsesByDay,
    fieldStats,
  });
});

export default router;

