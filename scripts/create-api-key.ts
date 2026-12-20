/**
 * Create an API key for /api/external/* without the admin UI (e.g. on a
 * headless VPS). Prints only the raw key on stdout so it can be piped
 * straight into an env file.
 *
 *   npx tsx scripts/create-api-key.ts "Hermes agent" listings:create listings:update articles:create articles:update
 *
 * Reads DATABASE_URL and API_KEY_HASH_SECRET from .env.local / .env.
 */
import { config } from 'dotenv';
config({ path: '.env.local' });
config();

import { createPrismaClient } from '../src/lib/db';
import { generateApiKey, isValidPermission } from '../src/lib/api-key';

async function main() {
  const [name, ...permissions] = process.argv.slice(2);
  if (!name || permissions.length === 0) {
    console.error('Usage: create-api-key.ts "<name>" <permission> [permission...]');
    process.exit(1);
  }
  const bad = permissions.filter((p) => !isValidPermission(p));
  if (bad.length) {
    console.error(`Unknown permission(s): ${bad.join(', ')}`);
    process.exit(1);
  }

  const prisma = createPrismaClient();
  const { raw, hash, preview } = generateApiKey();
  await prisma.apiKey.create({
    data: {
      name,
      keyHash: hash,
      keyPreview: preview,
      permissions: JSON.stringify(permissions),
      status: 'active',
    },
  });
  await prisma.$disconnect();
  console.error(`Created API key "${name}" (${preview}) with: ${permissions.join(', ')}`);
  process.stdout.write(raw + '\n');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
