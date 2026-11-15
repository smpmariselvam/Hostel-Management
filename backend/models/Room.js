const { createModel } = require('../db/fileStore');

module.exports = createModel('Room', {
  capacity: 2,
  roomType: 'Non-AC',
  occupants: [],
  status: 'available'
});
