import prisma from '../lib/prisma';
import { NotificationPayload } from '../types/notification';

export const sendInApp = async (payload: NotificationPayload) => {
    console.log(`[In-App Service] Saving to DB for User: ${payload.userId}`);

    // This creates a record in your PostgreSQL table!
    await prisma.notification.create({
        data: {
            userId: payload.userId,
            message: payload.message,
            channel: payload.channel,
            status: 'SENT' 
        }
    });

    console.log(`[In-App Service] Record created in Database.`);
};
