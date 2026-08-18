const dns = require('dns');
const mongoose = require('mongoose');

// Some routers/ISP DNS servers refuse to resolve *.mongodb.net (seen with
// ECONNREFUSED on SRV/A/TXT lookups). Falling back to public resolvers avoids
// depending on the OS/router DNS configuration.
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

async function connectDB() {
  mongoose.set('strictQuery', true);

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error('MONGODB_URI is not set in .env');
  }

  await mongoose.connect(uri);
  console.log(`[db] connected -> ${mongoose.connection.name}`);

  mongoose.connection.on('error', (err) => {
    console.error('[db] connection error:', err.message);
  });
  mongoose.connection.on('disconnected', () => {
    console.warn('[db] disconnected');
  });
}

module.exports = connectDB;
