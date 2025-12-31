// src/core/services.ts
import { db } from "./database";
import { chatMessages, chat_groups, group_members } from "./models";
import {
  ChatMessageSchema,
  ChatMessageType,
  ChatGroupSchema,
  GroupMemberSchema,
} from "./types";
import { eq, or, desc, and } from "drizzle-orm";

// --- Single insert ---
export async function addChatMessage(data: unknown) {
  const validMessage = ChatMessageSchema.parse(data);

  const result = await db.insert(chatMessages).values({
    id: crypto.randomUUID(),
    ...validMessage,
    time_sent: new Date(),
  });

  return result;
}

// --- Bulk insert ---
export async function addChatMessagesBulk(dataArray: unknown[]) {
  const validMessages: ChatMessageType[] = dataArray.map((data) =>
    ChatMessageSchema.parse(data)
  );

  const rows = validMessages.map((msg) => ({
    id: crypto.randomUUID(),
    ...msg,
    time_sent: new Date(),
  }));

  const result = await db.insert(chatMessages).values(rows);
  return result;
}

// --- Fetch all messages ---
export async function fetchAllMessages() {
  return await db.select().from(chatMessages);
}

// --- Fetch messages by sender or recipient (Paginated) ---
export async function fetchMessagesByUser(
  userId: string,
  limit: number = 20,
  offset: number = 0
) {
  return await db
    .select()
    .from(chatMessages)
    .where(
      or(eq(chatMessages.sender_id, userId), eq(chatMessages.recipient_id, userId))
    )
    .limit(limit)
    .offset(offset)
    .orderBy(desc(chatMessages.time_sent));
}

// --- Group Management ---

export async function createGroup(data: unknown) {
  const validGroup = ChatGroupSchema.parse(data);
  const groupId = crypto.randomUUID();

  await db.insert(chat_groups).values({
    id: groupId,
    ...validGroup,
  });

  return groupId;
}

export async function addMemberToGroup(data: unknown) {
  const validMember = GroupMemberSchema.parse(data);

  await db.insert(group_members).values({
    id: crypto.randomUUID(),
    ...validMember,
  });

  return true;
}

export async function fetchGroupMessages(
  groupId: string,
  limit: number = 20,
  offset: number = 0
) {
  return await db
    .select()
    .from(chatMessages)
    .where(eq(chatMessages.group_id, groupId))
    .limit(limit)
    .offset(offset)
    .orderBy(desc(chatMessages.time_sent));
}

export async function fetchGroupMembers(groupId: string) {
  return await db
    .select()
    .from(group_members)
    .where(eq(group_members.group_id, groupId));
}

export async function findGroupByName(name: string) {
  const result = await db
    .select()
    .from(chat_groups)
    .where(eq(chat_groups.name, name));
  return result[0];
}
