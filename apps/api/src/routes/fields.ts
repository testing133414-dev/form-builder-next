import { Router, type IRouter } from "express";
import { db } from "@formcraft/db";
import { formsTable, fieldsTable } from "@formcraft/db";
import { eq, and } from "drizzle-orm";
import {
  CreateFieldParams,
  CreateFieldBody,
  UpdateFieldParams,
  UpdateFieldBody,
  UpdateFieldResponse,
  DeleteFieldParams,
  ReorderFieldsParams,
  ReorderFieldsBody,
} from "@formcraft/schemas";

const router: IRouter = Router();

// POST /api/forms/:formId/fields
router.post("/forms/:formId/fields", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = CreateFieldParams.safeParse(req.params);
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

  const parsed = CreateFieldBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [field] = await db
    .insert(fieldsTable)
    .values({
      formId: params.data.formId,
      type: parsed.data.type as any,
      label: parsed.data.label,
      placeholder: parsed.data.placeholder,
      helpText: parsed.data.helpText,
      isRequired: parsed.data.isRequired ?? false,
      order: parsed.data.order,
      config: (parsed.data.config as any) ?? {},
      validations: (parsed.data.validations as any) ?? {},
    })
    .returning();

  res.status(201).json(field);
});

// POST /api/forms/:formId/fields/reorder
router.post("/forms/:formId/fields/reorder", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = ReorderFieldsParams.safeParse(req.params);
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

  const parsed = ReorderFieldsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await Promise.all(
    parsed.data.fieldIds.map((fieldId: string, index: number) =>
      db
        .update(fieldsTable)
        .set({ order: index })
        .where(and(eq(fieldsTable.id, fieldId), eq(fieldsTable.formId, params.data.formId)))
    )
  );

  const fields = await db
    .select()
    .from(fieldsTable)
    .where(eq(fieldsTable.formId, params.data.formId))
    .orderBy(fieldsTable.order);

  res.json(fields);
});

// PATCH /api/fields/:id
router.patch("/fields/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = UpdateFieldParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const parsed = UpdateFieldBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [field] = await db.select().from(fieldsTable).where(eq(fieldsTable.id, params.data.id));
  if (!field) {
    res.status(404).json({ error: "Field not found" });
    return;
  }

  // Verify ownership through form
  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, field.formId), eq(formsTable.userId, userId)));

  if (!form) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const [updated] = await db
    .update(fieldsTable)
    .set(parsed.data as any)
    .where(eq(fieldsTable.id, params.data.id))
    .returning();

  res.json(UpdateFieldResponse.parse(updated));
});

// DELETE /api/fields/:id
router.delete("/fields/:id", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = (req as any).user.id;

  const params = DeleteFieldParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }

  const [field] = await db.select().from(fieldsTable).where(eq(fieldsTable.id, params.data.id));
  if (!field) {
    res.status(404).json({ error: "Field not found" });
    return;
  }

  const [form] = await db
    .select()
    .from(formsTable)
    .where(and(eq(formsTable.id, field.formId), eq(formsTable.userId, userId)));

  if (!form) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  await db.delete(fieldsTable).where(eq(fieldsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;

