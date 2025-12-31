import { pgTable, varchar, text, timestamp, pgEnum } from "drizzle-orm/pg-core";

export const messageStatus = pgEnum("message_status", ["sent", "delivered", "read"]);

export const chat_groups = pgTable("chat_groups", {
  id: varchar("id", { length: 60 }).primaryKey(), // UUID string
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  created_at: timestamp("created_at").defaultNow(),
  updated_at: timestamp("updated_at").defaultNow(),
});

export const group_members = pgTable("group_members", {
  id: varchar("id", { length: 60 }).primaryKey(), // UUID string
  group_id: varchar("group_id", { length: 60 }).references(() => chat_groups.id),
  user_id: varchar("user_id", { length: 36 }).notNull(),
  joined_at: timestamp("joined_at").defaultNow(),
  is_admin: varchar("is_admin", { length: 5 }).default("false"), // true or false
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id", { length: 60 }).primaryKey(), // UUID string
  sender_id: varchar("sender_id", { length: 36 }).notNull(),
  recipient_id: varchar("recipient_id", { length: 36 }),
  group_id: varchar("group_id", { length: 60 }).references(() => chat_groups.id),
  message_text: text("message_text"),
  file_url: varchar("file_url", { length: 255 }),
  status: messageStatus("status").default("sent"),
  time_sent: timestamp("time_sent").defaultNow(),
  time_delivered: timestamp("time_delivered"),
  time_read: timestamp("time_read"),
});
