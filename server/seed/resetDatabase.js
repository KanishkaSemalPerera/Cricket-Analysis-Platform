require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');

const User = require('../models/User');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Venue = require('../models/Venue');
const Match = require('../models/Match');
const Innings = require('../models/Innings');
const Over = require('../models/Over');
const Ball = require('../models/Ball');

async function run() {
  await connectDB();

  const models = { User, Team, Player, Venue, Match, Innings, Over, Ball };
  for (const [name, Model] of Object.entries(models)) {
    const { deletedCount } = await Model.deleteMany({});
    console.log(`[reset] cleared ${name}: ${deletedCount} documents`);
  }

  const email = (process.env.SUPERADMIN_EMAIL || 'admin@cricketanalysis.local').toLowerCase();
  const passwordHash = await bcrypt.hash(process.env.SUPERADMIN_PASSWORD || 'ChangeMe!123', 10);
  await User.create({
    name: process.env.SUPERADMIN_NAME || 'Super Admin',
    email,
    passwordHash,
    role: 'superadmin',
    isVerified: true,
    inviteStatus: 'accepted',
  });
  console.log(`[reset] super admin recreated: ${email}`);

  console.log('\n[reset] database is clean. All other data must be entered manually via the UI.');
  process.exit(0);
}

run().catch((err) => {
  console.error('[reset] failed:', err);
  process.exit(1);
});
