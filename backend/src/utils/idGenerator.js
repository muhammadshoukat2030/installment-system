const Customer = require('../models/Customer');
const InstallmentPlan = require('../models/InstallmentPlan');
const Payment = require('../models/Payment');

async function generateCustomerId() {
  const count = await Customer.countDocuments();
  return `CUST-${String(count + 1).padStart(5, '0')}`;
}

async function generateContractId() {
  const count = await InstallmentPlan.countDocuments();
  return `CON-${String(count + 1).padStart(5, '0')}`;
}

async function generateReceiptNumber() {
  const count = await Payment.countDocuments();
  const year = new Date().getFullYear();
  return `RCPT-${year}-${String(count + 1).padStart(6, '0')}`;
}

module.exports = { generateCustomerId, generateContractId, generateReceiptNumber };
