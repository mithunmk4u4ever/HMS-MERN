const OpdVisit = require('../models/OpdVisit');

exports.getAll = async (req, res) => {
  const { date, status, patientId } = req.query;
  let filter = {};
  if (status) filter.status = status;
  if (patientId) filter.patient = patientId;
  if (date) {
    const start = new Date(date); start.setHours(0,0,0,0);
    const end   = new Date(date); end.setHours(23,59,59,999);
    filter.date = { $gte: start, $lte: end };
  }
  const visits = await OpdVisit.find(filter)
    .populate('patient','name patientId gender age bloodGroup phone')
    .populate('doctor','name staffId specialization')
    .sort({ date: -1 });
  res.json({ success: true, count: visits.length, data: visits });
};

exports.getOne = async (req, res) => {
  const visit = await OpdVisit.findById(req.params.id).populate('patient').populate('doctor');
  if (!visit) return res.status(404).json({ success: false, message: 'OPD visit not found' });
  res.json({ success: true, data: visit });
};

exports.create = async (req, res) => {
  const visit = await OpdVisit.create(req.body);
  await visit.populate('patient','name patientId gender age');
  await visit.populate('doctor','name staffId');
  res.status(201).json({ success: true, data: visit });
};

exports.update = async (req, res) => {
  const visit = await OpdVisit.findByIdAndUpdate(req.params.id, req.body, { new: true })
    .populate('patient','name patientId gender age').populate('doctor','name staffId');
  if (!visit) return res.status(404).json({ success: false, message: 'OPD visit not found' });
  res.json({ success: true, data: visit });
};

exports.remove = async (req, res) => {
  await OpdVisit.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'OPD visit deleted' });
};
