const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const makeToken = id => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
router.post('/register', async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    if (![name, email, password].every(value => typeof value === 'string' && value.trim())) return res.status(400).json({ success: false, message: 'Name, email and password are required' });
    if (name.trim().length > 80 || email.trim().length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return res.status(400).json({ success: false, message: 'Enter a valid name and email address' });
    if (password.length < 8 || password.length > 128) return res.status(400).json({ success: false, message: 'Password must contain 8 to 128 characters' });
    if (await User.findOne({ email: email.trim().toLowerCase() })) return res.status(409).json({ success: false, message: 'Email is already registered' });
    const user = await User.create({ name: name.trim(), email: email.trim(), password: await bcrypt.hash(password, 12) });
    res.status(201).json({ success: true, token: makeToken(user.id), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') return res.status(400).json({ success: false, message: 'Email and password are required' });
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+password');
    if (!user || !await bcrypt.compare(password || '', user.password)) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    res.json({ success: true, token: makeToken(user.id), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (e) { next(e); }
});
router.get('/me', protect, (req, res) => res.json({ success: true, user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } }));
module.exports = router;
