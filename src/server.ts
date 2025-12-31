import { ServerWebSocket } from "bun";
import {
    addChatMessage,
    fetchMessagesByUser,
    createGroup,
    addMemberToGroup,
    fetchGroupMessages,
    fetchGroupMembers,
    findGroupByName,
} from "./core/services";
import { ChatMessageSchema } from "./core/types";

// User data type for WebSocket
type WebSocketData = {
    userId: string;
};

// Store active connections: userId -> Set of WebSockets (supporting multiple tabs/devices)
const activeConnections = new Map<string, Set<ServerWebSocket<WebSocketData>>>();

const server = Bun.serve<WebSocketData>({
    port: 3002,
    fetch(req, server) {
        const url = new URL(req.url);
        const userId = url.searchParams.get("userId");

        if (!userId) {
            return new Response("userId is required", { status: 400 });
        }

        const success = server.upgrade(req, {
            data: { userId },
        });

        if (success) {
            // Bun automatically calls open()
            return undefined;
        }

        return new Response("Upgrade failed", { status: 500 });
    },
    websocket: {
        open(ws) {
            const userId = ws.data.userId;
            if (!activeConnections.has(userId)) {
                activeConnections.set(userId, new Set());
            }
            activeConnections.get(userId)?.add(ws);
            console.log(`User ${userId} connected`);
        },
        async message(ws, message) {
            try {
                const rawData = typeof message === "string" ? JSON.parse(message) : message;

                // Check if it's a special command or just a message
                if (rawData.type === "create_group") {
                    try {
                        const groupId = await createGroup(rawData.data);
                        ws.send(JSON.stringify({ type: "group_created", data: { groupId } }));
                    } catch (error) {
                        ws.send(JSON.stringify({ type: "error", message: "Failed to create group" }));
                    }
                    return;
                }

                if (rawData.type === "join_group") {
                    try {
                        await addMemberToGroup(rawData.data);
                        ws.send(JSON.stringify({ type: "group_joined", data: { success: true } }));
                    } catch (error) {
                        ws.send(JSON.stringify({ type: "error", message: "Failed to join group" }));
                    }
                    return;
                }

                // Handle Web Client "join" (Room Name)
                if (rawData.type === "join") {
                    const roomName = rawData.room;
                    const username = rawData.username;

                    let group = await findGroupByName(roomName);
                    let groupId = group?.id;

                    if (!groupId) {
                        try {
                            groupId = await createGroup({ name: roomName, description: "Created via Web Client" });
                        } catch (e) {
                            ws.send(JSON.stringify({ type: "error", message: "Failed to create group" }));
                            return;
                        }
                    }

                    try {
                        await addMemberToGroup({ group_id: groupId, user_id: username });
                        ws.send(JSON.stringify({
                            type: "system",
                            message: `Joined room ${roomName}`,
                            data: { groupId, roomName }
                        }));
                    } catch (e) {
                        // Likely already a member, just confirm join
                        ws.send(JSON.stringify({
                            type: "system",
                            message: `Joined room ${roomName}`,
                            data: { groupId, roomName }
                        }));
                    }
                    return;
                }

                // Handle Web Client "message"
                if (rawData.type === "message") {
                    // Translate to internal schema
                    // We need groupId. If client sent it, great. If not, look up by name (slower)
                    let groupId = rawData.groupId;
                    if (!groupId && rawData.room) {
                        const group = await findGroupByName(rawData.room);
                        groupId = group?.id;
                    }

                    if (groupId) {
                        const msgPayload = {
                            sender_id: rawData.username,
                            group_id: groupId,
                            message_text: rawData.message,
                            status: "sent"
                        };

                        // Treat as normal chat message now
                        // Just re-assign to rawData to fall through to validation? 
                        // Or recursively call message() data? 
                        // Easier to just duplicate the logic call or restructure.

                        // Let's persist and route here:
                        await addChatMessage(msgPayload);
                        const members = await fetchGroupMembers(groupId);
                        members.forEach((member) => {
                            const connections = activeConnections.get(member.user_id);
                            if (connections) {
                                connections.forEach(client => {
                                    if (client.readyState === WebSocket.OPEN) {
                                        // specific format for web client
                                        client.send(JSON.stringify({
                                            type: "message",
                                            message: rawData.message,
                                            username: rawData.username
                                        }));
                                    }
                                });
                            }
                        });
                    }
                    return;
                }

                // Validate as a chat message
                const parsedMessage = ChatMessageSchema.safeParse(rawData);

                if (!parsedMessage.success) {
                    ws.send(
                        JSON.stringify({ type: "error", message: "Invalid message format", errors: parsedMessage.error })
                    );
                    return;
                }

                const msgData = parsedMessage.data;

                // Persist message
                await addChatMessage(msgData);

                // Routing Logic
                if (msgData.group_id) {
                    // Group Chat
                    const members = await fetchGroupMembers(msgData.group_id);

                    members.forEach((member) => {
                        const memberId = member.user_id;
                        // Send to all members except sender (optional, but usually sender wants ack)
                        // Sending to all including sender for simplicity and consistency
                        const connections = activeConnections.get(memberId);
                        if (connections) {
                            connections.forEach(client => {
                                if (client.readyState === WebSocket.OPEN) {
                                    client.send(JSON.stringify({ type: "new_message", data: msgData }));
                                }
                            });
                        }
                    });

                } else if (msgData.recipient_id) {
                    // 1-on-1 Chat
                    const recipientConnections = activeConnections.get(msgData.recipient_id);
                    const senderConnections = activeConnections.get(msgData.sender_id);

                    // Construct outgoing payload
                    const payload = JSON.stringify({ type: "new_message", data: msgData });

                    // Send to recipient
                    if (recipientConnections) {
                        recipientConnections.forEach((client) => {
                            if (client.readyState === WebSocket.OPEN) {
                                client.send(payload);
                            }
                        });
                    }

                    // Send back to sender (confirm sent/sync other devices)
                    if (senderConnections) {
                        senderConnections.forEach((client) => {
                            // Don't echo back to the same socket if you want, but simple to just broadcast to all user's devices
                            if (client.readyState === WebSocket.OPEN) {
                                client.send(payload);
                            }
                        });
                    }
                }
            } catch (error) {
                console.error("Error processing message:", error);
                ws.send(JSON.stringify({ type: "error", message: "Internal server error" }));
            }
        },
        close(ws) {
            const userId = ws.data.userId;
            const connections = activeConnections.get(userId);
            if (connections) {
                connections.delete(ws);
                if (connections.size === 0) {
                    activeConnections.delete(userId);
                }
            }
            console.log(`User ${userId} disconnected`);
        },
    },
});

console.log(`WebSocket server running on port ${server.port}`);
