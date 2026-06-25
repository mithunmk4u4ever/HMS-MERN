/**
 * Seed script — creates the default admin user if not already present.
 * Run with: node seed.js
 */
const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const Staff = require('./models/Staff');

async function seed() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB');

  const existing = await Staff.findOne({ email: 'admin@medicare.com' });
  if (existing) {
    console.log('ℹ️  Admin user already exists — skipping seed.');
    process.exit(0);
  }

  await Staff.create({
    name:       'Admin User',
    role:       'Admin',
    department: 'Administration',
    phone:      '9999999999',
    email:      'admin@medicare.com',
    password:   'admin123',
    status:     'active',
  });

  console.log('🎉 Admin user created: admin@medicare.com / admin123');
  process.exit(0);
}

seed().catch(err => { console.error('❌ Seed failed:', err.message); process.exit(1); });
