require('dotenv').config();
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const Team = require('../models/Team');
const Player = require('../models/Player');
const Venue = require('../models/Venue');
const Match = require('../models/Match');
const User = require('../models/User');

const TEAM1_PLAYERS = [
  ['Arjun Mehta', 'batsman'], ['Vikram Rao', 'batsman'], ['Karan Bhatt', 'batsman'],
  ['Rohan Iyer', 'batsman'], ['Siddharth Nair', 'batsman'], ['Aditya Kulkarni', 'batsman'],
  ['Manav Joshi', 'bowler'], ['Rahul Deshmukh', 'bowler'], ['Yash Malhotra', 'bowler'],
  ['Devansh Pillai', 'bowler'], ['Kabir Chawla', 'bowler'], ['Nikhil Saxena', 'bowler'],
  ['Aryan Kapoor', 'allrounder'], ['Ishaan Verma', 'allrounder'],
  ['Ansh Reddy', 'wk'],
];

const TEAM2_PLAYERS = [
  ['Ethan Brooks', 'batsman'], ['Liam Carter', 'batsman'], ['Mason Reid', 'batsman'],
  ['Noah Fletcher', 'batsman'], ['Oliver Grant', 'batsman'], ['Lucas Hayes', 'batsman'],
  ['Jack Sullivan', 'bowler'], ['Henry Dawson', 'bowler'], ['Owen Whitfield', 'bowler'],
  ['Leo Ashworth', 'bowler'], ['Charlie Preston', 'bowler'], ['Finn Sutherland', 'bowler'],
  ['James Hartley', 'allrounder'], ['William Cross', 'allrounder'],
  ['George Ellison', 'wk'],
];

async function upsertTeam(name, shortCode, colorHex, roster, superAdmin) {
  let team = await Team.findOne({ shortCode });
  if (!team) {
    team = await Team.create({ name, shortCode, colorHex, createdBy: superAdmin._id });
    console.log(`[seed] team created: ${name} (${shortCode})`);
  } else {
    console.log(`[seed] team already exists: ${name} (${shortCode})`);
  }

  const existingCount = await Player.countDocuments({ teamId: team._id });
  if (existingCount === 0) {
    let jersey = 1;
    for (const [playerName, role] of roster) {
      await Player.create({ name: playerName, jerseyNumber: jersey++, role, teamId: team._id });
    }
    console.log(`[seed] added ${roster.length} players to ${shortCode}`);
  } else {
    console.log(`[seed] ${shortCode} already has ${existingCount} players — skipping`);
  }

  return team;
}

async function upsertAdmin(email, name, password, teamId) {
  let user = await User.findOne({ email });
  if (user) {
    console.log(`[seed] admin already exists: ${email}`);
    return user;
  }
  const passwordHash = await bcrypt.hash(password, 10);
  user = await User.create({
    name, email, passwordHash, role: 'admin', teamId,
    isVerified: true, inviteStatus: 'accepted',
  });
  console.log(`[seed] admin created: ${email}`);
  return user;
}

async function run() {
  await connectDB();

  const superAdmin = await User.findOne({ role: 'superadmin' });
  if (!superAdmin) {
    console.error('[seed] no super admin found — run `npm run seed` first');
    process.exit(1);
  }

  const team1 = await upsertTeam('Northside Strikers', 'NST', '#22D3EE', TEAM1_PLAYERS, superAdmin);
  const team2 = await upsertTeam('Riverside Titans', 'RVT', '#F59E0B', TEAM2_PLAYERS, superAdmin);

  let venue1 = await Venue.findOne({ name: 'Central Cricket Ground' });
  if (!venue1) {
    venue1 = await Venue.create({ name: 'Central Cricket Ground', city: 'Colombo', country: 'Sri Lanka', pitchType: 'balanced' });
    console.log('[seed] venue created: Central Cricket Ground');
  }
  let venue2 = await Venue.findOne({ name: 'Harborview Stadium' });
  if (!venue2) {
    venue2 = await Venue.create({ name: 'Harborview Stadium', city: 'Melbourne', country: 'Australia', pitchType: 'pace' });
    console.log('[seed] venue created: Harborview Stadium');
  }

  let match = await Match.findOne({ team1Id: team1._id, team2Id: team2._id, status: 'scheduled' });
  if (!match) {
    const scheduledAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    match = await Match.create({
      matchType: 'T20',
      totalOvers: 20,
      team1Id: team1._id,
      team2Id: team2._id,
      venueId: venue1._id,
      scheduledAt,
      createdBy: superAdmin._id,
    });
    console.log(`[seed] match scheduled: NST vs RVT at ${scheduledAt.toLocaleString()}`);
  } else {
    console.log('[seed] a scheduled NST vs RVT match already exists — skipping');
  }

  await upsertAdmin('analyst.nst@cricketanalysis.local', 'NST Analyst', 'Analyst123!', team1._id);
  await upsertAdmin('analyst.rvt@cricketanalysis.local', 'RVT Analyst', 'Analyst123!', team2._id);

  console.log('\n[seed] done.');
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
