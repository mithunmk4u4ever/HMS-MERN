const mongoose = require('mongoose');

const AdmissionSchema = new mongoose.Schema({
  admissionId:      { type: String, unique: true },
  patient:          { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  doctor:           { type: mongoose.Schema.Types.ObjectId, ref: 'Staff', required: true },
  bed:              { type: mongoose.Schema.Types.ObjectId, ref: 'Bed', required: true },
  ward:             String,
  admitDate:        { type: Date, default: Date.now },
  dischargeDate:    Date,
  reason:           { type: String, required: true },
  notes:            String,
  dischargeNotes:   String,
  dischargeCondition: { type: String, enum: ['Improved','Stable','Recovered','Referred','LAMA'] },
  status:           { type: String, enum: ['admitted','discharged'], default: 'admitted' },
}, { timestamps: true });

AdmissionSchema.pre('save', async function(next) {
  if (!this.admissionId) {
    const count = await mongoose.model('Admission').countDocuments();
    this.admissionId = `IPD-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Admission', AdmissionSchema);
