const mongoose = require('mongoose');

const PatientSchema = new mongoose.Schema({
  patientId:        { type: String, unique: true },
  name:             { type: String, required: true, trim: true },
  age:              Number,
  gender:           { type: String, enum: ['Male','Female','Other'] },
  dob:              Date,
  phone:            { type: String, required: true },
  email:            { type: String, lowercase: true },
  address:          String,
  bloodGroup:       { type: String, enum: ['A+','A-','B+','B-','AB+','AB-','O+','O-','Unknown'], default: 'Unknown' },
  emergencyContact: String,
  status:           { type: String, enum: ['active','inactive'], default: 'active' },
}, { timestamps: true });

PatientSchema.pre('save', async function(next) {
  if (!this.patientId) {
    const count = await mongoose.model('Patient').countDocuments();
    this.patientId = `PAT-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Patient', PatientSchema);
