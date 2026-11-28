require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

(async () => {
  try {
    if (process.env.ADMIN_SETUP_CONFIRM !== 'true') throw new Error('Set ADMIN_SETUP_CONFIRM=true for this one-time command.');
    if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.');
    if (!process.env.ADMIN_EMAIL || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(process.env.ADMIN_EMAIL)) throw new Error('Set a valid ADMIN_EMAIL.');
    if (!process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 12 || process.env.ADMIN_PASSWORD.length > 128) throw new Error('ADMIN_PASSWORD must contain 12 to 128 characters.');
    await mongoose.connect(process.env.MONGODB_URI);
    const email = process.env.ADMIN_EMAIL.trim().toLowerCase();
    if (await User.exists({ email })) throw new Error('An account with ADMIN_EMAIL already exists; no account was changed.');
    await User.create({ name: 'Portal Administrator', email, password: await bcrypt.hash(process.env.ADMIN_PASSWORD, 12), role: 'admin' });
    console.log('Administrator account created for:', email);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState) await mongoose.disconnect();
  }
})();
