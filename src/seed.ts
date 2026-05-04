import prisma from './lib/prisma';

async function main() {
  console.log('Seeding database...');

  // Delete existing data to avoid unique constraint errors
  await prisma.userPreferences.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.user.deleteMany();

  // Create a test user with preferences
  const user = await prisma.user.create({
    data: {
      email: 'test@example.com',
      name: 'Test User',
      
      preferences: {
        create: {
          email: true,
          sms: false, // Disabled for testing
          inApp: true,
          marketingEnabled: true,
          transactionalEnabled: true
        }
      }
    }
  });

  console.log('Test user and preferences created:', user);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
