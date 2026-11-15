const { createModel } = require('../db/fileStore');

module.exports = createModel('Maintenance', {
  priority: 'Low',
  status: 'Pending'
});
