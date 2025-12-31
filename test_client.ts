import { open } from "fs";

const userId1 = "user1";
const userId2 = "user2";
const user3 = "user3";

const connect = (id: string) => new WebSocket(`ws://localhost:3001?userId=${id}`);

async function test() {
    console.log("Starting tests...");

    // 1. Connect users
    const ws1 = connect(userId1);
    const ws2 = connect(userId2);
    const ws3 = connect(user3);

    const waitForOpen = (ws: WebSocket) => new Promise(resolve => ws.addEventListener("open", resolve));

    await Promise.all([waitForOpen(ws1), waitForOpen(ws2), waitForOpen(ws3)]);
    console.log("Users connected");

    // 2. Test 1-on-1
    console.log("Testing 1-on-1 message...");
    const msg1 = {
        sender_id: userId1,
        recipient_id: userId2,
        message_text: "Hello User 2 from User 1",
        status: "sent"
    };
    ws1.send(JSON.stringify(msg1));

    ws2.addEventListener("message", (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "new_message" && data.data.sender_id === userId1) {
            console.log("✅ 1-on-1 message received by User 2");
        }
    });

    // 3. Test Group Creation
    console.log("Testing Group Creation...");
    const createGroupMsg = {
        type: "create_group",
        data: {
            name: "Test Group",
            description: "A temporary test group"
        }
    };
    ws1.send(JSON.stringify(createGroupMsg));

    let groupId: string | null = null;

    ws1.addEventListener("message", (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "group_created") {
            groupId = data.data.groupId;
            console.log(`✅ Group created: ${groupId}`);

            // Join other users
            ws2.send(JSON.stringify({
                type: "join_group",
                data: { group_id: groupId, user_id: userId2 }
            }));

            ws3.send(JSON.stringify({
                type: "join_group",
                data: { group_id: groupId, user_id: user3 }
            }));
        }
    });

    // Wait a bit for joining
    await new Promise(r => setTimeout(r, 2000));

    // 4. Test Group Message
    if (groupId) {
        console.log("Testing Group Message...");
        const groupMsg = {
            sender_id: userId1,
            group_id: groupId,
            message_text: "Hello Group!",
            status: "sent"
        };

        ws1.send(JSON.stringify(groupMsg));

        ws3.addEventListener("message", (event) => {
            const data = JSON.parse(event.data);
            if (data.type === "new_message" && data.data.group_id === groupId) {
                console.log("✅ Group message received by User 3");
                process.exit(0);
            }
        });
    } else {
        console.log("❌ Failed to get groupId");
    }

}

test().catch(console.error);
