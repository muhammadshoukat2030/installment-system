const mongoose = require('mongoose');

const installmentPlanSchema = new mongoose.Schema(
  {
    contractId: { type: String, required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    productName: { type: String, required: true, trim: true },
    productDescription: { type: String, trim: true, default: '' },

    purchaseCost: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    downPayment: { type: Number, required: true, min: 0, default: 0 },

    // remainingAmount = sellingPrice - downPayment - sum(actual payments)
    remainingAmount: { type: Number, required: true, min: 0 },

    monthlyInstallment: { type: Number, required: true, min: 0 },
    installmentDurationMonths: { type: Number, required: true, min: 1 },

    startDate: { type: Date, required: true },
    firstDueDate: { type: Date, required: true },

    // Derived / cached financial figures (always recalculated server-side)
    expectedProfit: { type: Number, default: 0 },
    expectedLoss: { type: Number, default: 0 },
    profitMargin: { type: Number, default: 0 },
    totalPaid: { type: Number, default: 0 },

    status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'CANCELLED'], default: 'ACTIVE' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

installmentPlanSchema.methods.recalculateProfit = function recalculateProfit() {
  const diff = this.sellingPrice - this.purchaseCost;
  if (diff > 0) {
    this.expectedProfit = diff;
    this.expectedLoss = 0;
  } else if (diff < 0) {
    this.expectedProfit = 0;
    this.expectedLoss = Math.abs(diff);
  } else {
    this.expectedProfit = 0;
    this.expectedLoss = 0;
  }
  this.profitMargin = this.sellingPrice > 0 ? (this.expectedProfit / this.sellingPrice) * 100 : 0;
};

module.exports = mongoose.model('InstallmentPlan', installmentPlanSchema);
