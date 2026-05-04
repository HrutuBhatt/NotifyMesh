import { NotificationPayload } from '../types/notification';
import prisma from '../lib/prisma';

export const sendEmail = async (payload: NotificationPayload) => {
    console.log(`[Email Service] Sending to User ${payload.userId}...`);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    // Update the DB status to SENT
    await prisma.notification.update({
        where: { id: payload.notificationId },
        data: { status: 'SENT' }
    });
    console.log(`[Email Service] Notification ${payload.notificationId} updated to SENT.`);
};