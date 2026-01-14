/**
 * Database Seed Script
 * Creates initial admin user and test data
 */

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seed...');

  // Create admin user
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@plexsub.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123456';
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash,
      role: 'admin',
      subscriptionStatus: 'active',
      subscriptionPlatform: 'plex',
      subscriptionEnd: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
    },
  });

  console.log(`Admin user created/updated: ${admin.email}`);

  // Create default settings
  const defaultSettings = [
    { key: 'site_name', value: 'PlexSub' },
    { key: 'site_description', value: 'Votre service de streaming personnel' },
    { key: 'support_email', value: 'support@plexsub.com' },
    { key: 'currency_symbol', value: '€' },
  ];

  for (const setting of defaultSettings) {
    await prisma.setting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }

  console.log('Default settings created');

  // Create sample media items for development
  if (process.env.NODE_ENV === 'development') {
    const sampleMedia = [
      {
        plexId: 'sample-1',
        title: 'Film Exemple 1',
        year: 2024,
        type: 'movie' as const,
        synopsis: 'Un film passionnant avec des rebondissements.',
        genres: ['Action', 'Aventure'],
        rating: 8.5,
        duration: 120,
      },
      {
        plexId: 'sample-2',
        title: 'Série Exemple 1',
        year: 2023,
        type: 'series' as const,
        synopsis: 'Une série captivante à binge-watcher.',
        genres: ['Drame', 'Thriller'],
        rating: 9.0,
        duration: 45,
      },
    ];

    for (const media of sampleMedia) {
      await prisma.mediaItem.upsert({
        where: { plexId: media.plexId },
        update: media,
        create: media,
      });
    }

    console.log('Sample media items created');
  }

  console.log('Database seed completed!');
}

main()
  .catch((e) => {
    console.error('Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
