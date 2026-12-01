import bcrypt from 'bcryptjs';
import prisma from './prisma.js';

export const seedAdmin = async () => {
  try {
    const adminEmail = 'kinboadmin@gmail.com';
    const existingAdmin = await prisma.user.findFirst({
      where: {
        email: {
          equals: adminEmail,
          mode: 'insensitive',
        },
      },
    });

    if (!existingAdmin) {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash('Kinboadmin@gmail.com', salt);

      await prisma.user.create({
        data: {
          email: 'Kinboadmin@gmail.com',
          password: hashedPassword,
          name: 'Admin',
          role: 'ADMIN',
        },
      });
      console.log('Default Admin created: Kinboadmin@gmail.com');
    }
  } catch (error) {
    // If DB is not connected yet, log notice without crashing server
    console.log('Note: Database connection or tables not ready yet for admin check:', error.message);
  }
};
