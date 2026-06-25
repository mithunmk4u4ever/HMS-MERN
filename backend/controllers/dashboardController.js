const Patient    = require('../models/Patient');
const Appointment= require('../models/Appointment');
const OpdVisit   = require('../models/OpdVisit');
const Admission  = require('../models/Admission');
const Bed        = require('../models/Bed');
const LabOrder   = require('../models/LabOrder');
const Drug       = require('../models/Drug');
const Invoice    = require('../models/Invoice');
const Staff      = require('../models/Staff');

exports.getStats = async (req, res) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const todayEnd = new Date(); todayEnd.setHours(23,59,59,999);

  const [
    totalPatients, todayAppts, opdToday,
    currentAdmissions, beds, pendingLabs,
    lowStockDrugs, invoices, totalStaff,
  ] = await Promise.all([
    Patient.countDocuments({ status: 'active' }),
    Appointment.countDocuments({ date: { $gte: today, $lte: todayEnd } }),
    OpdVisit.countDocuments({ date: { $gte: today, $lte: todayEnd } }),
    Admission.countDocuments({ status: 'admitted' }),
    Bed.find(),
    LabOrder.countDocuments({ status: { $ne: 'completed' } }),
    Drug.countDocuments({ $expr: { $lte: ['$stock', '$reorderLevel'] } }),
    Invoice.find({ date: { $gte: today, $lte: todayEnd } }),
    Staff.countDocuments({ status: 'active' }),
  ]);

  const occupiedBeds  = beds.filter(b => b.status === 'occupied').length;
  const availableBeds = beds.filter(b => b.status === 'available').length;
  const todayRevenue  = invoices.reduce((s,i) => s + i.paid, 0);

  // Weekly patient activity (last 7 days)
  const weekly = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0,0,0,0);
    const de = new Date(d); de.setHours(23,59,59,999);
    const count = await Appointment.countDocuments({ date: { $gte: d, $lte: de } });
    weekly.push({ day: d.toLocaleDateString('en-IN',{weekday:'short'}), date: d.toISOString().split('T')[0], count });
  }

  // Bed occupancy by ward
  const wards = [...new Set(beds.map(b => b.ward))];
  const bedOccupancy = wards.map(ward => {
    const wb  = beds.filter(b => b.ward === ward);
    const occ = wb.filter(b => b.status === 'occupied').length;
    return { ward, total: wb.length, occupied: occ, available: wb.length - occ, pct: Math.round((occ/wb.length)*100) };
  });

  res.json({ success: true, data: {
    totalPatients, todayAppts, opdToday,
    currentAdmissions, totalBeds: beds.length, occupiedBeds, availableBeds,
    pendingLabs, lowStockDrugs, todayRevenue, totalStaff,
    weekly, bedOccupancy,
  }});
};
