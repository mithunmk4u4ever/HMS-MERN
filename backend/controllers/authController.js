const Staff = require('../models/Staff');

// @desc  Login
// @route POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ success: false, message: 'Email and password required' });
  const staff = await Staff.findOne({ email }).select('+password');
  if (!staff || !(await staff.matchPassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
  const token = staff.getSignedToken();
  res.json({ success: true, token, user: { id: staff._id, name: staff.name, role: staff.role, email: staff.email, staffId: staff.staffId } });
};

// @desc  Get current user
// @route GET /api/auth/me
exports.getMe = async (req, res) => {
  res.json({ success: true, data: req.user });
};
