import express from 'express';
import cors from 'cors';
import { sendNotification } from '../queue/rabbitmq';
import { NotificationPayload } from '../types/notification';
import prisma from '../lib/prisma';
import redisClient from '../lib/redis';
 
const app = express();

// Middleware
app.use(cors());
app.use(express.json());

const PORT = 3000;

app.post('/api/notifications', async (req, res) => {
    const { userId, message, channel, priority, type } = req.body;

    // 1. Basic Validation
    if (!userId || !message || !channel || !type) {
        return res.status(400).json({ error: "Missing required fields (userId, message, channel, type)" });
    }

    try {
        // 2. Rate Limiting Check (Max 5 per minute)
        const rateLimitKey = `ratelimit:${userId}`;
        const currentCount = await redisClient.incr(rateLimitKey);

        if (currentCount === 1) {
            // First request in the window, set expiration to 60s
            await redisClient.expire(rateLimitKey, 60);
        }

        if (currentCount > 5) {
            console.log(`[API] Rate limit exceeded for user: ${userId}`);
            return res.status(429).json({ 
                error: "Rate limit exceeded. Max 5 notifications per minute." 
            });
        }

        // 3. Verify User and Fetch Preferences
        const user = await prisma.user.findUnique({ 
            where: { id: userId },
            include: { preferences: true }
        });

        if (!user) {
            return res.status(404).json({ error: "User not found. Please seed a user first." });
        }

        // 4. Check User Preferences
        const prefs = user.preferences;
        if (prefs) {
            if (channel === 'EMAIL' && !prefs.email) return res.status(403).json({ error: "Email channel is disabled for this user" });
            if (channel === 'SMS' && !prefs.sms) return res.status(403).json({ error: "SMS channel is disabled for this user" });
            if (channel === 'IN_APP' && !prefs.inApp) return res.status(403).json({ error: "In-App notifications are disabled for this user" });

            if (type === 'MARKETING' && !prefs.marketingEnabled) return res.status(403).json({ error: "Marketing notifications are disabled for this user" });
            if (type === 'TRANSACTIONAL' && !prefs.transactionalEnabled) return res.status(403).json({ error: "Transactional notifications are disabled for this user" });
        }

        // 5. Create the notification record in DB (Status: PENDING)
        const notification = await prisma.notification.create({
            data: {
                userId,
                message,
                channel,
                status: 'PENDING' 
            }
        });

        // 6. Send to Queue
        const queuePayload: NotificationPayload = {
            notificationId: notification.id,
            userId,
            message,
            channel,
            type,
            priority
        };

        await sendNotification(JSON.stringify(queuePayload));

        console.log(`[API] Notification ${notification.id} created and queued.`);
        
        res.status(202).json({ 
            message: "Notification queued",
            notificationId: notification.id 
        });

    } catch (error) {
        console.error("API Error:", error);
        res.status(500).json({ error: "Internal Server Error" });
    }
});

app.get('/api/notifications/:userId', async (req, res) => {
    const { userId } = req.params;
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId: userId },
            orderBy: { createdAt: 'desc' } 
        });
        res.json(notifications);
    } catch (error) {
        console.error("Error fetching notifications:", error);
        res.status(500).json({ error: "Failed to fetch notifications" });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Notification API is running on http://localhost:${PORT}`);
});
