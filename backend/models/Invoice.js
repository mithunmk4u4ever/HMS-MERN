const mongoose = require('mongoose');

const InvoiceItemSchema = new mongoose.Schema({
  description: String, quantity: Number, rate: Number, amount: Number,
}, { _id: false });

const InvoiceSchema = new mongoose.Schema({
  invoiceId:   { type: String, unique: true },
  patient:     { type: mongoose.Schema.Types.ObjectId, ref: 'Patient', required: true },
  visitRef:    String,
  visitType:   { type: String, enum: ['OPD','IPD','Emergency','Diagnostic'], default: 'OPD' },
  date:        { type: Date, default: Date.now },
  items:       { type: [InvoiceItemSchema], default: [] },
  subtotal:    { type: Number, default: 0 },
  discount:    { type: Number, default: 0 },
  tax:         { type: Number, default: 0 },
  total:       { type: Number, default: 0 },
  paid:        { type: Number, default: 0 },
  balance:     { type: Number, default: 0 },
  paymentMode: { type: String, enum: ['Cash','Card','UPI','Insurance','Cheque'], default: 'Cash' },
  status:      { type: String, enum: ['paid','partial','unpaid'], default: 'unpaid' },
}, { timestamps: true });

InvoiceSchema.pre('save', async function(next) {
  if (!this.invoiceId) {
    const count = await mongoose.model('Invoice').countDocuments();
    this.invoiceId = `INV-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Invoice', InvoiceSchema);
