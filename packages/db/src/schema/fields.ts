import { pgTable, text, boolean, timestamp, integer, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { formsTable } from "./forms";

export const fieldTypeEnum = pgEnum("field_type", [
  "SHORT_TEXT",
  "LONG_TEXT",
  "EMAIL",
  "NUMBER",
  "SINGLE_SELECT",
  "MULTI_SELECT",
  "CHECKBOX",
  "DROPDOWN",
  "RATING",
  "DATE",
  "PHONE",
  "URL",
]);

export const fieldsTable = pgTable("fields", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  formId: text("form_id").notNull().references(() => formsTable.id, { onDelete: "cascade" }),
  type: fieldTypeEnum("type").notNull(),
  label: text("label").notNull(),
  placeholder: text("placeholder"),
  helpText: text("help_text"),
  isRequired: boolean("is_required").default(false).notNull(),
  order: integer("order").notNull(),
  config: jsonb("config").default({}),
  validations: jsonb("validations").default({}),
  conditionalLogic: jsonb("conditional_logic"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Field = typeof fieldsTable.$inferSelect;
export type InsertField = typeof fieldsTable.$inferInsert;
