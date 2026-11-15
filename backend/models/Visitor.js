const { createModel } = require('../db/fileStore');

module.exports = createModel('Visitor', {
  visitorIdType: 'Other',
  status: 'Checked In'
});
