const { createModel } = require('../db/fileStore');

module.exports = createModel('Bill', {
  status: 'unpaid'
});
