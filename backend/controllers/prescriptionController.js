const Prescription = require('../models/Prescription');

exports.getAll = async (req, res) => {
  const { status, patientId } = req.query;
  let filter = {};
  if (status) filter.status = status;
  if (patientId) filter.patient = patientId;
  const rxs = await Prescription.find(filter)
    .populate('patient','name patientId gender age')
    .populate('doctor','name staffId qualification')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: rxs.length, data: rxs });
};

exports.getOne = async (req, res) => {
  const rx = await Prescription.findById(req.params.id).populate('patient').populate('doctor');
  if (!rx) return res.status(404).json({ success: false, message: 'Prescription not found' });
  res.json({ success: true, data: rx });
};

exports.create = async (req, res) => {
  const rx = await Prescription.create(req.body);
  await rx.populate('patient','name patientId'); await rx.populate('doctor','name qualification');
  res.status(201).json({ success: true, data: rx });
};

exports.update = async (req, res) => {
  const rx = await Prescription.findByIdAndUpdate(req.params.id, req.body, { new: true })
    .populate('patient','name patientId').populate('doctor','name qualification');
  if (!rx) return res.status(404).json({ success: false, message: 'Prescription not found' });
  res.json({ success: true, data: rx });
};

exports.remove = async (req, res) => {
  await Prescription.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Prescription deleted' });
};
