const mongoose = require('mongoose');

const LabResultSchema = new mongoose.Schema({
  testName: String, value: String, reference: String,
  flag: { type: String, enum: ['normal','high','low','borderline','critical'], default: 'normal' },
}, { _id: false });

const LabOrderSchema = new mongoose.Schema({
  orderId:    { type: String, unique: true },
  patient:    { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor:     { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  visitRef:   String,
  tests:      { type: [String], required: true },
  status:     { type: String, enum: ['ordered','sample-collected','processing','completed'], default: 'ordered' },
  results:    { type: [LabResultSchema], default: [] },
  labRemarks: String,
  reportedAt: Date,
}, { timestamps: true });

LabOrderSchema.pre('save', async function(next) {
  if (!this.orderId) {
    const count = await mongoose.model('LabOrder').countDocuments();
    this.orderId = `LAB-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('LabOrder', LabOrderSchema);
