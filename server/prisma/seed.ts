import '../src/config/env.js';
import { GameCategory } from '@prisma/client';
import { prisma } from '../src/config/prisma.js';

async function main() {
  const demo = await prisma.user.upsert({
    where: { username: 'numera_pilot' },
    update: {},
    create: {
      username: 'numera_pilot',
      displayName: 'Arena Pilot',
      avatarId: 'prism-cyan',
      countryCode: 'IN',
      isGuest: true,
    },
  });

  for (const category of Object.values(GameCategory)) {
    await prisma.categoryRating.upsert({
      where: { userId_category: { userId: demo.id, category } },
      update: {},
      create: {
        userId: demo.id,
        category,
        rating: 1200,
      },
    });
  }

  console.log('[seed] seeded baseline user:', demo.username);
}

main()
  .catch((e) => {
    console.error('[seed] error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
