import { pgTable, text, boolean, timestamp, integer, pgEnum } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { usersTable } from "./auth";
import { themesTable } from "./themes";

export const visibilityEnum = pgEnum("visibility", ["PUBLIC", "UNLISTED"]);
export const formStatusEnum = pgEnum("form_status", ["DRAFT", "PUBLISHED", "ARCHIVED"]);

export const formsTable = pgTable("forms", {
  id: text("id").primaryKey().default(sql`gen_random_uuid()`),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  themeId: text("theme_id").references(() => themesTable.id, { onDelete: "set null" }),
  status: formStatusEnum("status").default("DRAFT").notNull(),
  visibility: visibilityEnum("visibility").default("PUBLIC").notNull(),
  isPasswordProtected: boolean("is_password_protected").default(false),
  password: text("password"),
  responseLimit: integer("response_limit"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  allowMultipleResponses: boolean("allow_multiple_responses").default(true),
  showProgressBar: boolean("show_progress_bar").default(true),
  confirmationMessage: text("confirmation_message"),
  redirectUrl: text("redirect_url"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Form = typeof formsTable.$inferSelect;
export type InsertForm = typeof formsTable.$inferInsert;
