import { pgTable, serial, text, integer, timestamp, varchar } from "drizzle-orm/pg-core";

export const boostJobs = pgTable("boost_jobs", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 100 }).notNull(),
  targetViews: integer("target_views").notNull(),
  completedViews: integer("completed_views").notNull().default(0),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
