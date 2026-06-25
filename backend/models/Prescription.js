const mongoose = require('mongoose');

const MedicationSchema = new mongoose.Schema({
  name: String, dose: String, frequency: String,
  duration: String, instructions: String,
}, { _id: false });

const PrescriptionSchema = new mongoose.Schema({
  rxId:       { type: String, unique: true },
  patient:    { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor:     { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  visitRef:   String, // visitId or admissionId string
  date:       { type: Date, default: Date.now },
  diagnosis:  { type: String, required: true },
  medications:{ type: [MedicationSchema], default: [] },
  advice:     String,
  followUp:   Date,
  status:     { type: String, enum: ['active','dispensed'], default: 'active' },
}, { timestamps: true });

PrescriptionSchema.pre('save', async function(next) {
  if (!this.rxId) {
    const count = await mongoose.model('Prescription').countDocuments();
    this.rxId = `RX-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Prescription', PrescriptionSchema);
