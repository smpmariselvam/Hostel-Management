const { createModel } = require('../db/fileStore');

module.exports = createModel('Billing', {
  additionalService: '',
  additionalAmount: 0,
  discount: 0,
  lateFee: 0,
  status: 'Pending'
});
