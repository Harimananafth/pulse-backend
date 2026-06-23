/* eslint-disable */
import 'dotenv/config';
import { Pool } from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import bcrypt from 'bcrypt';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

// ─── Helpers ─────────────────────────────────────────────────────────────────

const hash = (password: string) => bcrypt.hash(password, 12);

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);
const hoursAgo = (n: number) => new Date(Date.now() - n * 3_600_000);
const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  console.log('Seeding Pulse database...\n');

  // ── 1. USERS ───────────────────────────────────────────────────────────────
  console.log('Creating users...');

  const [fitaHash, rivoHash, soanHash, heryHash] = await Promise.all([
    hash('Password123!'),
    hash('Password123!'),
    hash('Password123!'),
    hash('Password123!'),
  ]);

  const fita = await prisma.user.upsert({
    where: { email: 'fita@pulse.dev' },
    update: {},
    create: {
      username: 'fitahiana',
      display_name: 'Fitahiana R.',
      email: 'fita@pulse.dev',
      password_hash: fitaHash,
      bio: 'Full-stack dev | Next.js + NestJS | ENI Antananarivo',
      avatar_url: 'https://api.dicebear.com/9.x/initials/svg?seed=Fitahiana',
      is_verified: true,
      provider: 'LOCAL',
      last_seen_at: minutesAgo(2),
    },
  });

  const rivo = await prisma.user.upsert({
    where: { email: 'rivo@pulse.dev' },
    update: {},
    create: {
      username: 'rivo_dev',
      display_name: 'Rivo',
      email: 'rivo@pulse.dev',
      password_hash: rivoHash,
      bio: 'Backend enjoyer | Postgres addict | OSS contributor',
      avatar_url: 'https://api.dicebear.com/9.x/initials/svg?seed=Rivo',
      is_verified: true,
      provider: 'LOCAL',
      last_seen_at: minutesAgo(5),
    },
  });

  const soan = await prisma.user.upsert({
    where: { email: 'soan@pulse.dev' },
    update: {},
    create: {
      username: 'soan_ui',
      display_name: 'Soan',
      email: 'soan@pulse.dev',
      password_hash: soanHash,
      bio: 'UI/UX Designer turned dev Figma → code',
      avatar_url: 'https://api.dicebear.com/9.x/initials/svg?seed=Soan',
      is_verified: true,
      provider: 'LOCAL',
      last_seen_at: hoursAgo(1),
    },
  });

  const hery = await prisma.user.upsert({
    where: { email: 'hery@pulse.dev' },
    update: {},
    create: {
      username: 'hery42',
      display_name: 'Hery M.',
      email: 'hery@pulse.dev',
      password_hash: heryHash,
      bio: 'DevOps & Docker nerd. Coffee then deploy.',
      avatar_url: 'https://api.dicebear.com/9.x/initials/svg?seed=Hery',
      is_verified: true,
      provider: 'LOCAL',
      last_seen_at: daysAgo(1),
    },
  });

  // Compte Google — pas de password_hash
  const mila = await prisma.user.upsert({
    where: { email: 'mila@gmail.com' },
    update: {},
    create: {
      username: 'mila_codes',
      display_name: 'Mila',
      email: 'mila@gmail.com',
      password_hash: null,
      bio: 'React Native dev | Making apps Antananarivo',
      avatar_url: 'https://api.dicebear.com/9.x/initials/svg?seed=Mila',
      is_verified: true,
      provider: 'GOOGLE',
      last_seen_at: hoursAgo(3),
    },
  });

  // Compte non vérifié — inscription récente
  const noel = await prisma.user.upsert({
    where: { email: 'noel@pulse.dev' },
    update: {},
    create: {
      username: 'noel_js',
      display_name: 'Noel',
      email: 'noel@pulse.dev',
      password_hash: await hash('Password123!'),
      bio: null,
      avatar_url: null,
      is_verified: false,
      provider: 'LOCAL',
      last_seen_at: null,
    },
  });

  console.log(`6 users created\n`);

  // ── 2. VERIFICATION TOKENS ────────────────────────────────────────────────
  console.log('Creating verification tokens...');

  // Token actif : Noel doit vérifier son email
  await prisma.verificationToken.upsert({
    where: { token: '00000000-veri-fica-tion-000000000001' },
    update: {},
    create: {
      user_id: noel.id,
      token: '00000000-veri-fica-tion-000000000001',
      type: 'EMAIL',
      expires_at: hoursAgo(-23), // expire dans 23h (valeur négative = futur)
      used_at: null,
    },
  });

  // Token déjà utilisé : fita a vérifié son email il y a 7 jours
  await prisma.verificationToken.upsert({
    where: { token: '00000000-veri-fica-tion-000000000002' },
    update: {},
    create: {
      user_id: fita.id,
      token: '00000000-veri-fica-tion-000000000002',
      type: 'EMAIL',
      expires_at: daysAgo(6),
      used_at: daysAgo(7),
    },
  });

  // Token de reset de mot de passe expiré : rivo a demandé un reset il y a 2 jours
  await prisma.verificationToken.upsert({
    where: { token: '00000000-veri-fica-tion-000000000003' },
    update: {},
    create: {
      user_id: rivo.id,
      token: '00000000-veri-fica-tion-000000000003',
      type: 'RESET',
      expires_at: daysAgo(1), // expiré hier
      used_at: null, // il n'a pas cliqué dessus à temps
    },
  });

  console.log('3 verification tokens created\n');

  // ── 3. REFRESH TOKENS ─────────────────────────────────────────────────────
  console.log('Creating refresh tokens...');

  // On stocke des hash
  const [fitaTokenHash, rivoTokenHash, soanTokenHash] = await Promise.all([
    hash('fita-refresh-token-uuid-placeholder'),
    hash('rivo-refresh-token-uuid-placeholder'),
    hash('soan-refresh-token-uuid-placeholder'),
  ]);

  await prisma.refreshToken.createMany({
    skipDuplicates: true,
    data: [
      { user_id: fita.id, token_hash: fitaTokenHash, expires_at: daysAgo(-7) },
      { user_id: rivo.id, token_hash: rivoTokenHash, expires_at: daysAgo(-7) },
      { user_id: soan.id, token_hash: soanTokenHash, expires_at: daysAgo(-3) },
    ],
  });

  console.log('   ✓ 3 refresh tokens created\n');

  // ── 4. CONVERSATIONS ──────────────────────────────────────────────────────
  console.log('Creating conversations...');

  // Conv 1 : fita ↔ rivo — debug NestJS, conversation active
  const convFitaRivo = await prisma.conversation.create({
    data: {
      type: 'DM',
      participants: {
        create: [
          { user_id: fita.id, last_read_at: minutesAgo(1) },
          { user_id: rivo.id, last_read_at: minutesAgo(3) },
        ],
      },
    },
  });

  // Conv 2 : fita ↔ soan — feedback UI
  const convFitaSoan = await prisma.conversation.create({
    data: {
      type: 'DM',
      participants: {
        create: [
          { user_id: fita.id, last_read_at: hoursAgo(2) },
          { user_id: soan.id, last_read_at: hoursAgo(1) },
        ],
      },
    },
  });

  // Conv 3 : rivo ↔ soan — Prisma en prod
  const convRivoSoan = await prisma.conversation.create({
    data: {
      type: 'DM',
      participants: {
        create: [
          { user_id: rivo.id, last_read_at: daysAgo(1) },
          { user_id: soan.id, last_read_at: hoursAgo(5) },
        ],
      },
    },
  });

  // Conv 4 : fita ↔ hery — fita a des messages non lus
  const convFitaHery = await prisma.conversation.create({
    data: {
      type: 'DM',
      participants: {
        create: [
          { user_id: fita.id, last_read_at: null }, // pas encore lu
          { user_id: hery.id, last_read_at: hoursAgo(2) },
        ],
      },
    },
  });

  // Conv 5 : fita ↔ mila — conversation ancienne
  const convFitaMila = await prisma.conversation.create({
    data: {
      type: 'DM',
      participants: {
        create: [
          { user_id: fita.id, last_read_at: daysAgo(3) },
          { user_id: mila.id, last_read_at: daysAgo(3) },
        ],
      },
    },
  });

  console.log('   ✓ 5 conversations created\n');

  // ── 5. MESSAGES ───────────────────────────────────────────────────────────
  console.log('Creating messages...');

  // ── Conv 1 : fita ↔ rivo — debug WebSocket NestJS ───────────────────────
  await prisma.message.createMany({
    data: [
      {
        conv_id: convFitaRivo.id,
        sender_id: fita.id,
        content: "Yo t'es là ?",
        status: 'READ',
        created_at: minutesAgo(30),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: fita.id,
        content: "J'ai besoin d'un coup de main sur la Gateway NestJS",
        status: 'READ',
        created_at: minutesAgo(29),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: rivo.id,
        content: "Ouais je suis là, c'est quoi le problème ?",
        status: 'READ',
        created_at: minutesAgo(27),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: fita.id,
        content:
          "La connexion Socket.io plante avec une 401, j'ai pourtant passé le token dans auth: { token }",
        status: 'READ',
        created_at: minutesAgo(25),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: rivo.id,
        content:
          "T'as vérifié que le JwtService est bien injecté dans le Gateway ?",
        status: 'READ',
        created_at: minutesAgo(23),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: rivo.id,
        content:
          "Le truc classique c'est d'oublier de l'ajouter dans les imports du ChatModule",
        status: 'READ',
        created_at: minutesAgo(22),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: fita.id,
        content:
          "Ah ouais c'était ça 😭 JwtModule.register() manquait dans ChatModule",
        status: 'READ',
        created_at: minutesAgo(15),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: fita.id,
        content: 'Ça marche maintenant, merci frère 🙏',
        status: 'READ',
        created_at: minutesAgo(14),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: rivo.id,
        content:
          "Normal 😄 pense à faire le @UseGuards sur le Gateway aussi pendant que t'es dedans",
        status: 'READ',
        created_at: minutesAgo(10),
      },
      {
        conv_id: convFitaRivo.id,
        sender_id: fita.id,
        content: 'Yep déjà fait ! Le WsJwtGuard est en place ✅',
        status: 'DELIVERED', // rivo est connecté mais n'a pas encore vu
        created_at: minutesAgo(2),
      },
    ],
  });

  // ── Conv 2 : fita ↔ soan — feedback maquette Pulse ───────────────────────
  await prisma.message.createMany({
    data: [
      {
        conv_id: convFitaSoan.id,
        sender_id: soan.id,
        content:
          "J'ai regardé ta maquette Pulse, t'as un vrai sens du design !",
        status: 'READ',
        created_at: hoursAgo(5),
      },
      {
        conv_id: convFitaSoan.id,
        sender_id: soan.id,
        content: 'Le Kinetic Brutalism avec le lime ça claque vraiment',
        status: 'READ',
        created_at: hoursAgo(5),
      },
      {
        conv_id: convFitaSoan.id,
        sender_id: fita.id,
        content: "Merci ! Claude m'a aidé à définir le design system 😅",
        status: 'READ',
        created_at: hoursAgo(4),
      },
      {
        conv_id: convFitaSoan.id,
        sender_id: fita.id,
        content:
          "T'as des retours sur les bulles de message ? Les coins coupés te semblent lisibles ?",
        status: 'READ',
        created_at: hoursAgo(4),
      },
      {
        conv_id: convFitaSoan.id,
        sender_id: soan.id,
        content:
          "Oui c'est très reconnaissable, ça donne une identité forte à l'app",
        status: 'READ',
        created_at: hoursAgo(3),
      },
      {
        conv_id: convFitaSoan.id,
        sender_id: soan.id,
        content:
          'Par contre je mettrais le timestamp en dehors de la bulle, pas en dessous',
        status: 'READ',
        created_at: hoursAgo(3),
      },
      {
        conv_id: convFitaSoan.id,
        sender_id: fita.id,
        content:
          'Bonne remarque, je vais tester les deux et voir ce qui respire mieux',
        status: 'READ',
        created_at: hoursAgo(2),
      },
    ],
  });

  // ── Conv 3 : rivo ↔ soan — Prisma migrations en prod ────────────────────
  await prisma.message.createMany({
    data: [
      {
        conv_id: convRivoSoan.id,
        sender_id: soan.id,
        content: 'Rivo, comment tu gères les migrations Prisma en prod ?',
        status: 'READ',
        created_at: daysAgo(2),
      },
      {
        conv_id: convRivoSoan.id,
        sender_id: rivo.id,
        content:
          'Je fais `prisma migrate deploy` dans le pipeline CI/CD, jamais à la main',
        status: 'READ',
        created_at: daysAgo(2),
      },
      {
        conv_id: convRivoSoan.id,
        sender_id: rivo.id,
        content:
          "Et j'ai toujours un snapshot de la BDD avant chaque deploy critique",
        status: 'READ',
        created_at: daysAgo(2),
      },
      {
        conv_id: convRivoSoan.id,
        sender_id: soan.id,
        content: 'Ok merci, je galérais avec ça sur Render',
        status: 'READ',
        created_at: daysAgo(1),
      },
      {
        conv_id: convRivoSoan.id,
        sender_id: rivo.id,
        content:
          'Sur Render tu peux ajouter la commande migrate deploy dans le start command du service 👌',
        status: 'DELIVERED',
        created_at: hoursAgo(6),
      },
    ],
  });

  // ── Conv 4 : fita ↔ hery — messages non lus (badge unread) ──────────────
  await prisma.message.createMany({
    data: [
      {
        conv_id: convFitaHery.id,
        sender_id: hery.id,
        content: 'Ça avance le projet Pulse ?',
        status: 'DELIVERED', // fita ne l'a pas encore lu
        created_at: hoursAgo(3),
      },
      {
        conv_id: convFitaHery.id,
        sender_id: hery.id,
        content:
          "J'ai dockerisé mon app NestJS si tu veux voir un exemple de Dockerfile multi-stage",
        status: 'DELIVERED',
        created_at: hoursAgo(2),
      },
      {
        conv_id: convFitaHery.id,
        sender_id: hery.id,
        content: "Le build final fait moins de 200MB c'est propre",
        status: 'SENT', // le plus récent, pas encore distribué
        created_at: hoursAgo(1),
      },
    ],
  });

  // ── Conv 5 : fita ↔ mila — hackathon Smart City ──────────────────────────
  await prisma.message.createMany({
    data: [
      {
        conv_id: convFitaMila.id,
        sender_id: mila.id,
        content: "Fita ! T'as vu le hackathon Smart City ?",
        status: 'READ',
        created_at: daysAgo(5),
      },
      {
        conv_id: convFitaMila.id,
        sender_id: fita.id,
        content:
          'Oui on a participé avec mon équipe ! On a eu la 1ère place 🏆',
        status: 'READ',
        created_at: daysAgo(5),
      },
      {
        conv_id: convFitaMila.id,
        sender_id: mila.id,
        content: "Sérieux ?! Félicitations 🔥 c'était quoi votre projet ?",
        status: 'READ',
        created_at: daysAgo(5),
      },
      {
        conv_id: convFitaMila.id,
        sender_id: fita.id,
        content:
          'Une plateforme Smart City pour Fianarantsoa avec visites 360°, routing optimisé et un module éco-énergie',
        status: 'READ',
        created_at: daysAgo(4),
      },
      {
        conv_id: convFitaMila.id,
        sender_id: mila.id,
        content: "C'est ouf 😮 vous avez mis ça en ligne ?",
        status: 'READ',
        created_at: daysAgo(4),
      },
      {
        conv_id: convFitaMila.id,
        sender_id: fita.id,
        content: 'Ouais ! fayze.vercel.app tu peux tester 👀',
        status: 'READ',
        created_at: daysAgo(3),
      },
      {
        conv_id: convFitaMila.id,
        sender_id: mila.id,
        content: 'Je regarde ça ce soir, impressionnant vraiment 🙌',
        status: 'READ',
        created_at: daysAgo(3),
      },
    ],
  });

  console.log('   ✓ 32 messages created\n');

  // ── Résumé ────────────────────────────────────────────────────────────────
  const [uC, cC, pC, mC, vC, rC] = await Promise.all([
    prisma.user.count(),
    prisma.conversation.count(),
    prisma.participant.count(),
    prisma.message.count(),
    prisma.verificationToken.count(),
    prisma.refreshToken.count(),
  ]);

  console.log('────────────────────────────────────');
  console.log(' Seed terminé !\n');
  console.log(`   Users              : ${uC}`);
  console.log(`   Conversations      : ${cC}`);
  console.log(`   Participants       : ${pC}`);
  console.log(`   Messages           : ${mC}`);
  console.log(`   VerificationTokens : ${vC}`);
  console.log(`   RefreshTokens      : ${rC}`);
  console.log('────────────────────────────────────\n');
  console.log(' Credentials de test (password: Password123!)');
  console.log('   fita@pulse.dev  → @fitahiana  vérifié, LOCAL');
  console.log('   rivo@pulse.dev  → @rivo_dev   vérifié, LOCAL');
  console.log('   soan@pulse.dev  → @soan_ui    vérifié, LOCAL');
  console.log('   hery@pulse.dev  → @hery42     vérifié, LOCAL');
  console.log(
    '   mila@gmail.com  → @mila_codes  vérifié, GOOGLE (no password)',
  );
  console.log('   noel@pulse.dev  → @noel_js    non vérifié, LOCAL\n');
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(' Seed failed:', e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
