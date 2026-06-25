const Bed = require('../models/Bed');

exports.getAll = async (req, res) => {
  const { ward, status } = req.query;
  let filter = {};
  if (ward) filter.ward = ward;
  if (status) filter.status = status;
  const beds = await Bed.find(filter).populate('patient','name patientId').sort({ ward: 1, number: 1 });
  res.json({ success: true, count: beds.length, data: beds });
};

exports.update = async (req, res) => {
  const bed = await Bed.findByIdAndUpdate(req.params.id, req.body, { new: true }).populate('patient','name patientId');
  if (!bed) return res.status(404).json({ success: false, message: 'Bed not found' });
  res.json({ success: true, data: bed });
};
