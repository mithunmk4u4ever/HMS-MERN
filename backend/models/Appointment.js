const mongoose = require('mongoose');

const AppointmentSchema = new mongoose.Schema({
  appointmentId: { type: String, unique: true },
  patient:       { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor:        { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  date:          { type: Date, required: true },
  time:          { type: String, required: true },
  type:          { type: String, enum: ['OPD','IPD Consultation','Follow-up','Emergency'], default: 'OPD' },
  status:        { type: String, enum: ['scheduled','confirmed','completed','cancelled'], default: 'scheduled' },
  notes:         String,
}, { timestamps: true });

AppointmentSchema.pre('save', async function(next) {
  if (!this.appointmentId) {
    const count = await mongoose.model('Appointment').countDocuments();
    this.appointmentId = `APT-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Appointment', AppointmentSchema);
