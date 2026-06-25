const Drug      = require('../models/Drug');
const Dispensing= require('../models/Dispensing');
const Prescription = require('../models/Prescription');

// ── Drugs ──────────────────────────────────────────────────────────────────

exports.getAllDrugs = async (req, res) => {
  const { category, search } = req.query;
  let filter = {};
  if (category) filter.category = category;
  if (search) filter.name = { $regex: search, $options: 'i' };
  const drugs = await Drug.find(filter).sort({ name: 1 });
  res.json({ success: true, count: drugs.length, data: drugs });
};

exports.getDrug = async (req, res) => {
  const drug = await Drug.findById(req.params.id);
  if (!drug) return res.status(404).json({ success: false, message: 'Drug not found' });
  res.json({ success: true, data: drug });
};

exports.createDrug = async (req, res) => {
  const drug = await Drug.create(req.body);
  res.status(201).json({ success: true, data: drug });
};

exports.updateDrug = async (req, res) => {
  const drug = await Drug.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!drug) return res.status(404).json({ success: false, message: 'Drug not found' });
  res.json({ success: true, data: drug });
};

exports.deleteDrug = async (req, res) => {
  await Drug.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'Drug deleted' });
};

exports.adjustStock = async (req, res) => {
  const { type, qty } = req.body;
  const drug = await Drug.findById(req.params.id);
  if (!drug) return res.status(404).json({ success: false, message: 'Drug not found' });
  drug.stock = type === 'add' ? drug.stock + qty : Math.max(0, drug.stock - qty);
  await drug.save();
  res.json({ success: true, data: drug });
};

// ── Dispensing ─────────────────────────────────────────────────────────────

exports.getAllDispensing = async (req, res) => {
  const records = await Dispensing.find()
    .populate('patient','name patientId')
    .populate('prescription','rxId diagnosis')
    .populate('dispensedBy','name')
    .sort({ dispensedAt: -1 });
  res.json({ success: true, count: records.length, data: records });
};

exports.getDispensing = async (req, res) => {
  const record = await Dispensing.findById(req.params.id).populate('patient').populate('prescription');
  if (!record) return res.status(404).json({ success: false, message: 'Record not found' });
  res.json({ success: true, data: record });
};

exports.dispense = async (req, res) => {
  const { patient, prescription, items, dispensedBy } = req.body;
  // Validate and deduct stock
  for (const item of items) {
    const drug = await Drug.findById(item.drug);
    if (!drug) return res.status(404).json({ success: false, message: `Drug not found: ${item.drug}` });
    if (drug.stock < item.quantity) return res.status(400).json({ success: false, message: `Insufficient stock for ${drug.name}` });
    await Drug.findByIdAndUpdate(item.drug, { $inc: { stock: -item.quantity } });
    item.drugName = drug.name;
    item.rate = drug.sellingPrice;
    item.amount = drug.sellingPrice * item.quantity;
  }
  const totalAmount = items.reduce((s, i) => s + i.amount, 0);
  const record = await Dispensing.create({ patient, prescription, dispensedBy, items, totalAmount });
  if (prescription) await Prescription.findByIdAndUpdate(prescription, { status: 'dispensed' });
  await record.populate('patient','name patientId');
  res.status(201).json({ success: true, data: record });
};
