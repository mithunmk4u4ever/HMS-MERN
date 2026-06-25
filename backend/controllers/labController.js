const LabOrder = require('../models/LabOrder');

exports.getAll = async (req, res) => {
  const { status, patientId } = req.query;
  let filter = {};
  if (status) filter.status = status;
  if (patientId) filter.patient = patientId;
  const orders = await LabOrder.find(filter)
    .populate('patient','name patientId gender age')
    .populate('doctor','name staffId')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: orders.length, data: orders });
};

exports.getOne = async (req, res) => {
  const order = await LabOrder.findById(req.params.id).populate('patient').populate('doctor');
  if (!order) return res.status(404).json({ success: false, message: 'Lab order not found' });
  res.json({ success: true, data: order });
};

exports.create = async (req, res) => {
  const order = await LabOrder.create(req.body);
  await order.populate('patient','name patientId'); await order.populate('doctor','name');
  res.status(201).json({ success: true, data: order });
};

exports.updateResults = async (req, res) => {
  const { results, labRemarks, status } = req.body;
  const order = await LabOrder.findByIdAndUpdate(
    req.params.id,
    { results, labRemarks, status: status || 'completed', reportedAt: new Date() },
    { new: true }
  ).populate('patient','name patientId').populate('doctor','name');
  if (!order) return res.status(404).json({ success: false, message: 'Lab order not found' });
  res.json({ success: true, data: order });
};

exports.advanceStatus = async (req, res) => {
  const statusOrder = ['ordered','sample-collected','processing','completed'];
  const order = await LabOrder.findById(req.params.id);
  if (!order) return res.status(404).json({ success: false, message: 'Lab order not found' });
  const idx = statusOrder.indexOf(order.status);
  if (idx === statusOrder.length - 1) return res.status(400).json({ success: false, message: 'Already completed' });
  order.status = statusOrder[idx + 1];
  if (order.status === 'completed') order.reportedAt = new Date();
  await order.save();
  res.json({ success: true, data: order });
};

exports.remove = async (req, res) => {
  await LabOrder.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Lab order deleted' });
};
