const { createModel } = require('../db/fileStore');

module.exports = createModel('Notification', {
  type: 'general',
  isRead: false
});
