import { pgTable, text, integer } from "drizzle-orm/pg-core";

export const settingsTable = pgTable("settings", {
  id: integer("id").primaryKey().default(1),
  data: text("data").notNull(),
});

export type SettingsRow = typeof settingsTable.$inferSelect;
