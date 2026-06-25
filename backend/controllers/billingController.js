const Invoice = require('../models/Invoice');

exports.getAll = async (req, res) => {
  const { status, date, patientId } = req.query;
  let filter = {};
  if (status) filter.status = status;
  if (patientId) filter.patient = patientId;
  if (date) {
    const start = new Date(date); start.setHours(0,0,0,0);
    const end   = new Date(date); end.setHours(23,59,59,999);
    filter.date = { $gte: start, $lte: end };
  }
  const invoices = await Invoice.find(filter)
    .populate('patient','name patientId gender phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, count: invoices.length, data: invoices });
};

exports.getOne = async (req, res) => {
  const inv = await Invoice.findById(req.params.id).populate('patient');
  if (!inv) return res.status(404).json({ success: false, message: 'Invoice not found' });
  res.json({ success: true, data: inv });
};

exports.create = async (req, res) => {
  const { items, discount = 0 } = req.body;
  const subtotal = items.reduce((s, i) => s + i.amount, 0);
  const total    = Math.max(0, subtotal - discount);
  const paid     = req.body.paid || 0;
  const balance  = Math.max(0, total - paid);
  const status   = balance === 0 ? 'paid' : paid > 0 ? 'partial' : 'unpaid';
  const inv = await Invoice.create({ ...req.body, subtotal, total, balance, status });
  await inv.populate('patient','name patientId');
  res.status(201).json({ success: true, data: inv });
};

exports.recordPayment = async (req, res) => {
  const { amount, paymentMode } = req.body;
  const inv = await Invoice.findById(req.params.id);
  if (!inv) return res.status(404).json({ success: false, message: 'Invoice not found' });
  inv.paid    = inv.paid + amount;
  inv.balance = Math.max(0, inv.total - inv.paid);
  inv.status  = inv.balance === 0 ? 'paid' : 'partial';
  if (paymentMode) inv.paymentMode = paymentMode;
  await inv.save();
  res.json({ success: true, data: inv });
};

exports.remove = async (req, res) => {
  await Invoice.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Invoice deleted' });
};

exports.revenueStats = async (req, res) => {
  const invoices = await Invoice.find();
  const totalRevenue    = invoices.reduce((s,i) => s + i.paid, 0);
  const totalBilled     = invoices.reduce((s,i) => s + i.total, 0);
  const outstanding     = invoices.reduce((s,i) => s + i.balance, 0);
  const today = new Date(); today.setHours(0,0,0,0);
  const todayRevenue    = invoices.filter(i => new Date(i.date) >= today).reduce((s,i) => s + i.paid, 0);
  const byStatus = { paid: 0, partial: 0, unpaid: 0 };
  invoices.forEach(i => byStatus[i.status]++);
  res.json({ success: true, data: { totalRevenue, totalBilled, outstanding, todayRevenue, collectionRate: totalBilled ? ((totalRevenue/totalBilled)*100).toFixed(1) : 0, byStatus } });
};
