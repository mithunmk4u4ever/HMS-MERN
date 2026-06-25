const Patient = require('../models/Patient');

exports.getAll = async (req, res) => {
  const { search, status } = req.query;
  let filter = {};
  if (status) filter.status = status;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { patientId: { $regex: search, $options: 'i' } },
    { phone: { $regex: search, $options: 'i' } },
  ];
  const patients = await Patient.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: patients.length, data: patients });
};

exports.getOne = async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
  res.json({ success: true, data: patient });
};

exports.create = async (req, res) => {
  const patient = await Patient.create(req.body);
  res.status(201).json({ success: true, data: patient });
};

exports.update = async (req, res) => {
  const patient = await Patient.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
  res.json({ success: true, data: patient });
};

exports.remove = async (req, res) => {
  const patient = await Patient.findByIdAndDelete(req.params.id);
  if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });
  res.json({ success: true, message: 'Patient deleted' });
};
