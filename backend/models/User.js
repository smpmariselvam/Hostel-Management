const { createModel } = require('../db/fileStore');

module.exports = createModel('User', {
  role: 'resident',
  profilePic: 'https://cdn-icons-png.flaticon.com/512/149/149071.png',
  assignedRoom: null
});
