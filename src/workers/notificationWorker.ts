import { connect } from '../queue/rabbitmq';
import { NotificationPayload } from '../types/notification';
import { sendEmail } from '../services/email.service';
import { sendInApp } from '../services/inApp.service';
import prisma from '../lib/prisma';

const MAX_RETRIES = 3;
const QUEUE_NAME = "notification_queue";

const startWorker = async () => {
    const { channel } = await connect();

    console.log("Worker is running and waiting for jobs...");

    await channel.prefetch(1);
    channel.consume(QUEUE_NAME, async (msg) => {
        if (msg !== null) {
            const payload: NotificationPayload = JSON.parse(msg.content.toString());
            const retryCount = payload.retryCount || 0;

            try {
                console.log(`[Worker] Processing notification ${payload.notificationId} (Attempt: ${retryCount + 1})`);

                // Route to the correct service
                switch (payload.channel) {
                    case 'EMAIL':
                        await sendEmail(payload);
                        break;
                    case 'IN_APP':
                        await sendInApp(payload);
                        break;
                    default:
                        console.log(`[Worker] Channel ${payload.channel} not supported.`);
                }

                // Success! Acknowledge the message
                channel.ack(msg);

            } catch (error) {
                console.error(`[Worker] Error on attempt ${retryCount + 1}:`, error);

                if (retryCount < MAX_RETRIES) {
                    // Retry: Re-publish with incremented count
                    const retryPayload: NotificationPayload = {
                        ...payload,
                        retryCount: retryCount + 1
                    };

                    // We add a small delay before retrying (simple backoff simulation)
                    setTimeout(() => {
                        channel.sendToQueue(QUEUE_NAME, Buffer.from(JSON.stringify(retryPayload)), {
                            persistent: true
                        });
                    }, 5000 * (retryCount + 1)); // 5s, 10s, 15s...

                    console.log(`[Worker] Queued for retry ${retryCount + 1}/${MAX_RETRIES}`);
                } else {
                    // Fail: Mark as FAILED in the DB
                    await prisma.notification.update({
                        where: { id: payload.notificationId },
                        data: { status: 'FAILED' }
                    });
                    console.log(`[Worker] Max retries reached for ${payload.notificationId}. Marked as FAILED.`);
                }

                // Always ack the original message if we handled the error (re-queued or failed)
                channel.ack(msg);
            }
        }
    });
};

startWorker();
