const InstallmentPlan = require('../models/InstallmentPlan');
const Customer = require('../models/Customer');
const Installment = require('../models/Installment');
const asyncHandler = require('../middleware/asyncHandler');
const { generateContractId } = require('../utils/idGenerator');
const {
  createScheduleForPlan,
  changeDuration,
  changeMonthlyInstallment,
  recalcPlanTotals,
} = require('../services/installmentService');

const listPlans = asyncHandler(async (req, res) => {
  const { customerId, status } = req.query;
  const query = {};
  if (customerId) query.customerId = customerId;
  if (status) query.status = status;

  const plans = await InstallmentPlan.find(query).populate('customerId', 'name contactNumber').sort({ createdAt: -1 });
  res.json({ success: true, data: plans });
});

const getPlan = asyncHandler(async (req, res) => {
  const plan = await InstallmentPlan.findById(req.params.id).populate('customerId');
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const schedule = await Installment.find({ planId: plan._id }).sort({ installmentNumber: 1 });
  res.json({ success: true, data: { plan, schedule } });
});

const createPlan = asyncHandler(async (req, res) => {
  const {
    customerId,
    productName,
    productDescription,
    purchaseCost,
    sellingPrice,
    downPayment = 0,
    monthlyInstallment,
    installmentDurationMonths,
    startDate,
    firstDueDate,
    notes,
  } = req.body;

  if (!customerId || !productName || purchaseCost == null || sellingPrice == null || !monthlyInstallment || !installmentDurationMonths || !startDate || !firstDueDate) {
    return res.status(400).json({ success: false, message: 'Missing required contract fields.' });
  }

  const customer = await Customer.findById(customerId);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

  const remainingAmount = Math.round((sellingPrice - downPayment) * 100) / 100;
  if (remainingAmount < 0) {
    return res.status(400).json({ success: false, message: 'Down payment cannot exceed selling price.' });
  }

  const contractId = await generateContractId();
  const plan = new InstallmentPlan({
    contractId,
    customerId,
    productName,
    productDescription,
    purchaseCost,
    sellingPrice,
    downPayment,
    remainingAmount,
    monthlyInstallment,
    installmentDurationMonths,
    startDate,
    firstDueDate,
    notes,
  });
  plan.recalculateProfit();
  await plan.save();

  await createScheduleForPlan(plan);
  const updatedPlan = await recalcPlanTotals(plan._id);
  const schedule = await Installment.find({ planId: plan._id }).sort({ installmentNumber: 1 });

  res.status(201).json({ success: true, data: { plan: updatedPlan, schedule } });
});

const updatePlan = asyncHandler(async (req, res) => {
  const plan = await InstallmentPlan.findById(req.params.id);
  if (!plan) return res.status(404).json({ success: false, message: 'Plan not found.' });

  const editableFields = ['productName', 'productDescription', 'purchaseCost', 'notes', 'status'];
  editableFields.forEach((field) => {
    if (req.body[field] !== undefined) plan[field] = req.body[field];
  });
  plan.recalculateProfit();
  await plan.save();
  res.json({ success: true, data: plan });
});

const updateDuration = asyncHandler(async (req, res) => {
  const { newDurationMonths, confirm } = req.body;
  if (!newDurationMonths) {
    return res.status(400).json({ success: false, message: 'newDurationMonths is required.' });
  }
  if (!confirm) {
    return res.status(400).json({
      success: false,
      message:
        'You are changing the installment duration. Existing payment history will remain unchanged. Future unpaid installments will be recalculated. Resend with confirm: true to proceed.',
    });
  }

  const result = await changeDuration({ planId: req.params.id, newDurationMonths });
  res.json({ success: true, data: result });
});

const updateMonthlyInstallment = asyncHandler(async (req, res) => {
  const { newMonthlyInstallment, confirm } = req.body;
  if (!newMonthlyInstallment || newMonthlyInstallment <= 0) {
    return res.status(400).json({ success: false, message: 'newMonthlyInstallment must be greater than 0.' });
  }
  if (!confirm) {
    return res.status(400).json({
      success: false,
      message: 'This will change future installment amounts. Resend with confirm: true to proceed.',
    });
  }

  const result = await changeMonthlyInstallment({ planId: req.params.id, newMonthlyInstallment });
  res.json({ success: true, data: result });
});

module.exports = { listPlans, getPlan, createPlan, updatePlan, updateDuration, updateMonthlyInstallment };
