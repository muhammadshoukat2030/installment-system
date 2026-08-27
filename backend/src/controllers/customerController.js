const Customer = require('../models/Customer');
const InstallmentPlan = require('../models/InstallmentPlan');
const asyncHandler = require('../middleware/asyncHandler');
const { generateCustomerId } = require('../utils/idGenerator');

const listCustomers = asyncHandler(async (req, res) => {
  const { search, status, page = 1, limit = 20 } = req.query;
  const query = {};

  if (status === 'archived') query.isArchived = true;
  else if (status === 'active') query.isArchived = false;

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { contactNumber: { $regex: search, $options: 'i' } },
      { cnic: { $regex: search, $options: 'i' } },
      { customerId: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const [customers, total] = await Promise.all([
    Customer.find(query).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    Customer.countDocuments(query),
  ]);

  res.json({ success: true, data: customers, total, page: Number(page), pages: Math.ceil(total / limit) });
});

const getCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

  const plans = await InstallmentPlan.find({ customerId: customer._id }).sort({ createdAt: -1 });
  res.json({ success: true, data: { customer, plans } });
});

const createCustomer = asyncHandler(async (req, res) => {
  const { name, contactNumber } = req.body;
  if (!name || !contactNumber) {
    return res.status(400).json({ success: false, message: 'Name and contact number are required.' });
  }

  const customerId = await generateCustomerId();
  const customer = await Customer.create({ ...req.body, customerId });
  res.status(201).json({ success: true, data: customer });
});

const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

  const { customerId, ...updatable } = req.body;
  Object.assign(customer, updatable);
  await customer.save();
  res.json({ success: true, data: customer });
});

const archiveCustomer = asyncHandler(async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) return res.status(404).json({ success: false, message: 'Customer not found.' });

  const hasHistory = await InstallmentPlan.exists({ customerId: customer._id });

  if (req.query.permanent === 'true') {
    if (hasHistory) {
      return res.status(400).json({
        success: false,
        message: 'This customer has financial history. Archiving is recommended instead of permanent deletion.',
      });
    }
    await customer.deleteOne();
    return res.json({ success: true, message: 'Customer permanently deleted.' });
  }

  customer.isArchived = true;
  await customer.save();
  res.json({ success: true, data: customer });
});

module.exports = { listCustomers, getCustomer, createCustomer, updateCustomer, archiveCustomer };
