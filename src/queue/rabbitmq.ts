import amqp from 'amqplib';

const queueName = "notification_queue";
const rabbit_url = "amqp://guest:guest@localhost:5672";

export async function connect(){
    //1. establish the connection
    const connection = await amqp.connect(rabbit_url);

    //2. create a channel
    const channel = await connection.createChannel();

    //3. assert the queue
    await channel.assertQueue(queueName, {
        durable: true
    });

    return {connection, channel};
}

export async function sendNotification(message:string){
    const {connection, channel} = await connect();
    const buffer = Buffer.from(message);
    channel.sendToQueue(queueName, buffer, {
        persistent: true
    });

    console.log(`[Notification Sent] ${message}`);
    
    setTimeout(() => {
        connection.close();
    }, 500);
}

export async function receiveNotification() {
    const { channel } = await connect();

    console.log(" [*] Waiting for messages in %s. To exit press CTRL+C", queueName);

    // Consume messages
    channel.consume(queueName, (msg) => {
        if (msg !== null) {
            console.log(" [x] Received: %s", msg.content.toString());
            
            // Acknowledge the message 
            channel.ack(msg);
        }
    });
}
