require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');

async function run() {
  await connectDB();

  const email = (process.env.SUPERADMIN_EMAIL || 'admin@cricketanalysis.local').toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`[seed] super admin already exists: ${email}`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(process.env.SUPERADMIN_PASSWORD || 'ChangeMe!123', 10);
  await User.create({
    name: process.env.SUPERADMIN_NAME || 'Super Admin',
    email,
    passwordHash,
    role: 'superadmin',
    isVerified: true,
    inviteStatus: 'accepted',
  });

  console.log(`[seed] super admin created: ${email}`);
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
