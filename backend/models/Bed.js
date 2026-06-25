const mongoose = require('mongoose');

const BedSchema = new mongoose.Schema({
  bedId:   { type: String, unique: true, required: true },
  ward:    { type: String, required: true },
  number:  { type: String, required: true },
  type:    { type: String, enum: ['General','ICU','Private','Semi-Private','Pediatric'], default: 'General' },
  status:  { type: String, enum: ['available','occupied','maintenance'], default: 'available' },
  patient: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', default: null },
}, { timestamps: true });

module.exports = mongoose.model('Bed', BedSchema);
