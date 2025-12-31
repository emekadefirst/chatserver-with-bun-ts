import { z } from "zod";

// Validate incoming message data
// Validate incoming message data
export const ChatMessageSchema = z.object({
  sender_id: z.string().min(1),
  recipient_id: z.string().min(1).optional(), // Optional for group messages
  group_id: z.string().min(1).optional(), // Optional for DMs
  message_text: z.string().min(1),
  file_url: z.string().url().nullable().optional(),
  status: z.enum(["sent", "delivered", "read"]).optional(), // Status is optional on send
});

export const ChatGroupSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const GroupMemberSchema = z.object({
  group_id: z.string().min(1),
  user_id: z.string().min(1),
  is_admin: z.string().optional(), // "true" or "false"
});

// Type inferred from Zod
// Type inferred from Zod
export type ChatMessageType = z.infer<typeof ChatMessageSchema>;
export type ChatGroupType = z.infer<typeof ChatGroupSchema>;
export type GroupMemberType = z.infer<typeof GroupMemberSchema>;
