import { pgTable, text, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { formsTable } from "./forms";
import { fieldsTable } from "./fields";

export const responsesTable = pgTable("responses", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  formId: text("form_id").notNull().references(() => formsTable.id, { onDelete: "cascade" }),
  respondentEmail: text("respondent_email"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  metadata: jsonb("metadata").default({}),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  isComplete: boolean("is_complete").default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const answersTable = pgTable("answers", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  responseId: text("response_id").notNull().references(() => responsesTable.id, { onDelete: "cascade" }),
  fieldId: text("field_id").notNull().references(() => fieldsTable.id, { onDelete: "cascade" }),
  value: jsonb("value").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Response = typeof responsesTable.$inferSelect;
export type InsertResponse = typeof responsesTable.$inferInsert;
export type Answer = typeof answersTable.$inferSelect;
export type InsertAnswer = typeof answersTable.$inferInsert;
