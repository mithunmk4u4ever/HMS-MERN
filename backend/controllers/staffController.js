const Staff = require('../models/Staff');

exports.getAll = async (req, res) => {
  const { role, department, search, status } = req.query;
  let filter = {};
  if (role) filter.role = role;
  if (department) filter.department = department;
  if (status) filter.status = status;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { staffId: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];
  const staff = await Staff.find(filter).sort({ role: 1, name: 1 });
  res.json({ success: true, count: staff.length, data: staff });
};

exports.getOne = async (req, res) => {
  const member = await Staff.findById(req.params.id);
  if (!member) return res.status(404).json({ success: false, message: 'Staff not found' });
  res.json({ success: true, data: member });
};

exports.create = async (req, res) => {
  // Set default password = phone number
  if (!req.body.password) req.body.password = req.body.phone;
  const member = await Staff.create(req.body);
  res.status(201).json({ success: true, data: member });
};

exports.update = async (req, res) => {
  const member = await Staff.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!member) return res.status(404).json({ success: false, message: 'Staff not found' });
  res.json({ success: true, data: member });
};

exports.remove = async (req, res) => {
  await Staff.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Staff deleted' });
};
