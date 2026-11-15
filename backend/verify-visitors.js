/**
 * Quick verification for visitor APIs using the local file database.
 */
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { seedDatabase } = require('./seed');
const app = require('./server');
const jwt = require('jsonwebtoken');
const User = require('./models/User');

process.env.JWT_SECRET = process.env.JWT_SECRET || 'local_dev_jwt_secret_change_me';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function request(method, url, { token, body } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;

  return new Promise((resolve) => {
    const server = app.listen(0, async () => {
      const { port } = server.address();
      try {
        const response = await fetch(`http://127.0.0.1:${port}${url}`, {
          method: method.toUpperCase(),
          headers,
          body: body ? JSON.stringify(body) : undefined
        });
        const text = await response.text();
        let data;
        try { data = JSON.parse(text); } catch { data = text; }
        resolve({ status: response.status, data });
      } catch (err) {
        resolve({ status: 0, data: { message: err.message } });
      } finally {
        server.close();
      }
    });
  });
}

async function runPass(passNumber, tokens, residentId) {
  console.log(`\n========== PASS ${passNumber} ==========`);

  const rooms = await request('get', '/api/rooms', { token: tokens.admin });
  assert(rooms.status === 200 && Array.isArray(rooms.data), 'Rooms API failed');
  console.log('✓ Rooms API');

  const created = await request('post', '/api/visitors', {
    token: tokens.resident,
    body: {
      visitorName: `Guest ${passNumber}`,
      visitorPhone: '9876543210',
      purpose: 'Family visit',
      visitorIdType: 'Aadhaar'
    }
  });
  assert(created.status === 201, `Check-in failed: ${JSON.stringify(created.data)}`);
  console.log('✓ Visitor check-in');

  const list = await request('get', '/api/visitors', { token: tokens.admin });
  assert(list.status === 200 && list.data.length >= 1, 'List visitors failed');
  console.log('✓ List visitors');

  const checkout = await request('put', `/api/visitors/${created.data._id}/checkout`, {
    token: tokens.resident
  });
  assert(checkout.status === 200 && checkout.data.status === 'Checked Out', 'Checkout failed');
  console.log('✓ Checkout');

  assert(residentId, 'resident id missing');
  console.log(`========== PASS ${passNumber} OK ==========`);
}

async function main() {
  await seedDatabase({ exitProcess: false });

  const admin = await User.findOne({ email: 'admin@hostel.com' });
  const resident = await User.findOne({ email: 'resident1@hostel.com' });
  const tokenFor = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

  const tokens = {
    admin: tokenFor(admin),
    resident: tokenFor(resident)
  };

  await runPass(1, tokens, resident._id);
  await runPass(2, tokens, resident._id);

  console.log('\nAll local file-DB visitor checks passed twice.');
  process.exit(0);
}

main().catch((err) => {
  console.error('VERIFICATION FAILED:', err);
  process.exit(1);
});
