const Appointment = require('../models/Appointment');

exports.getAll = async (req, res) => {
  const { date, status, patientId, doctorId } = req.query;
  let filter = {};
  if (status) filter.status = status;
  if (patientId) filter.patient = patientId;
  if (doctorId) filter.doctor = doctorId;
  if (date) {
    const start = new Date(date); start.setHours(0,0,0,0);
    const end   = new Date(date); end.setHours(23,59,59,999);
    filter.date = { $gte: start, $lte: end };
  }
  const appointments = await Appointment.find(filter)
    .populate('patient','name patientId gender age phone')
    .populate('doctor','name staffId role specialization')
    .sort({ date: 1, time: 1 });
  res.json({ success: true, count: appointments.length, data: appointments });
};

exports.getOne = async (req, res) => {
  const appt = await Appointment.findById(req.params.id).populate('patient doctor');
  if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
  res.json({ success: true, data: appt });
};

exports.create = async (req, res) => {
  const appt = await Appointment.create(req.body);
  await appt.populate('patient','name patientId'); await appt.populate('doctor','name staffId');
  res.status(201).json({ success: true, data: appt });
};

exports.update = async (req, res) => {
  const appt = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true })
    .populate('patient','name patientId').populate('doctor','name staffId');
  if (!appt) return res.status(404).json({ success: false, message: 'Appointment not found' });
  res.json({ success: true, data: appt });
};

exports.remove = async (req, res) => {
  await Appointment.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Appointment deleted' });
};
