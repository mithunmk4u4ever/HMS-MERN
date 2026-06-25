const mongoose = require('mongoose');

const VitalsSchema = new mongoose.Schema({
  bp: String, temp: String, pulse: String,
  weight: String, height: String, spo2: String,
}, { _id: false });

const OpdVisitSchema = new mongoose.Schema({
  visitId:        { type: String, unique: true },
  patient:        { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor:         { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  appointment:    { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
  date:           { type: Date, default: Date.now },
  vitals:         VitalsSchema,
  chiefComplaint: String,
  diagnosis:      String,
  notes:          String,
  status:         { type: String, enum: ['waiting','in-progress','completed'], default: 'waiting' },
}, { timestamps: true });

OpdVisitSchema.pre('save', async function(next) {
  if (!this.visitId) {
    const count = await mongoose.model('OpdVisit').countDocuments();
    this.visitId = `OPD-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('OpdVisit', OpdVisitSchema);
