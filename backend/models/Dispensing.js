const mongoose = require('mongoose');

const DispenseItemSchema = new mongoose.Schema({
  drug:     { type: mongoose.Schema.Types.ObjectId, ref: 'Drug' },
  drugName: String,
  quantity: Number,
  rate:     Number,
  amount:   Number,
}, { _id: false });

const DispensingSchema = new mongoose.Schema({
  dispensingId:   { type: String, unique: true },
  patient:        { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  prescription:   { type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' },
  dispensedBy:    { type: mongoose.Schema.Types.ObjectId, ref: 'Staff' },
  items:          { type: [DispenseItemSchema], required: true },
  totalAmount:    { type: Number, default: 0 },
  dispensedAt:    { type: Date, default: Date.now },
}, { timestamps: true });

DispensingSchema.pre('save', async function(next) {
  if (!this.dispensingId) {
    const count = await mongoose.model('Dispensing').countDocuments();
    this.dispensingId = `DIS-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Dispensing', DispensingSchema);
