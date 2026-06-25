const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const StaffSchema = new mongoose.Schema({
  staffId:        { type: String, unique: true },
  name:           { type: String, required: true, trim: true },
  role:           { type: String, required: true, enum: ['Doctor','Nurse','Lab Technician','Pharmacist','Receptionist','Admin','Support Staff'] },
  department:     { type: String, required: true },
  specialization: String,
  qualification:  String,
  phone:          { type: String, required: true },
  email:          { type: String, unique: true, sparse: true, lowercase: true },
  password:       { type: String, select: false },
  joinDate:       Date,
  schedule:       String,
  address:        String,
  status:         { type: String, enum: ['active','inactive'], default: 'active' },
}, { timestamps: true });

// Auto-generate staffId
StaffSchema.pre('save', async function(next) {
  if (!this.staffId) {
    const count = await mongoose.model('Staff').countDocuments();
    this.staffId = `STF-${String(count + 1).padStart(4, '0')}`;
  }
  if (this.isModified('password') && this.password) {
    this.password = await bcrypt.hash(this.password, 12);
  }
  next();
});

StaffSchema.methods.matchPassword = async function(entered) {
  return await bcrypt.compare(entered, this.password);
};

StaffSchema.methods.getSignedToken = function() {
  return jwt.sign({ id: this._id, role: this.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });
};

module.exports = mongoose.model('Staff', StaffSchema);
