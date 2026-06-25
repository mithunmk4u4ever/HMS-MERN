const mongoose = require('mongoose');

const DrugSchema = new mongoose.Schema({
  drugId:        { type: String, unique: true },
  name:          { type: String, required: true, trim: true },
  category:      { type: String, required: true },
  manufacturer:  String,
  batchNo:       String,
  expiry:        String,
  stock:         { type: Number, default: 0, min: 0 },
  unit:          { type: String, default: 'Tablets' },
  purchasePrice: { type: Number, default: 0 },
  sellingPrice:  { type: Number, default: 0 },
  reorderLevel:  { type: Number, default: 50 },
}, { timestamps: true });

DrugSchema.pre('save', async function(next) {
  if (!this.drugId) {
    const count = await mongoose.model('Drug').countDocuments();
    this.drugId = `DRG-${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

DrugSchema.virtual('stockStatus').get(function() {
  if (this.stock === 0) return 'out-of-stock';
  if (this.stock <= this.reorderLevel) return 'low-stock';
  return 'in-stock';
});

module.exports = mongoose.model('Drug', DrugSchema);
