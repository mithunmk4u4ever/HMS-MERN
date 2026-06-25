const Admission = require('../models/Admission');
const Bed       = require('../models/Bed');

exports.getAll = async (req, res) => {
  const { status } = req.query;
  let filter = {};
  if (status) filter.status = status;
  const admissions = await Admission.find(filter)
    .populate('patient','name patientId gender age')
    .populate('doctor','name staffId')
    .populate('bed','bedId ward number type')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: admissions.length, data: admissions });
};

exports.getOne = async (req, res) => {
  const adm = await Admission.findById(req.params.id).populate('patient').populate('doctor').populate('bed');
  if (!adm) return res.status(404).json({ success: false, message: 'Admission not found' });
  res.json({ success: true, data: adm });
};

exports.admit = async (req, res) => {
  const bed = await Bed.findById(req.body.bed);
  if (!bed || bed.status !== 'available') return res.status(400).json({ success: false, message: 'Bed not available' });
  const adm = await Admission.create({ ...req.body, ward: bed.ward, status: 'admitted' });
  await Bed.findByIdAndUpdate(bed._id, { status: 'occupied', patient: req.body.patient });
  await adm.populate('patient','name patientId'); await adm.populate('doctor','name'); await adm.populate('bed','bedId ward number');
  res.status(201).json({ success: true, data: adm });
};

exports.discharge = async (req, res) => {
  const adm = await Admission.findByIdAndUpdate(req.params.id, { ...req.body, status: 'discharged', dischargeDate: new Date() }, { new: true });
  if (!adm) return res.status(404).json({ success: false, message: 'Admission not found' });
  await Bed.findByIdAndUpdate(adm.bed, { status: 'available', patient: null });
  res.json({ success: true, data: adm });
};
