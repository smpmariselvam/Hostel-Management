const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const roomRoutes = require('./routes/roomRoutes');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const billingRoutes = require('./routes/billingRoutes');
const visitorRoutes = require('./routes/visitorRoutes');

app.use('/api/rooms', roomRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/visitors', visitorRoutes);

app.get('/', (req, res) => {
  res.send('Hostel Management API is running (local file database)!');
});

const PORT = process.env.PORT || 5050;

if (require.main === module) {
  (async () => {
    const User = require('./models/User');
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('📦 No local data found — seeding demo accounts...');
      const { seedDatabase } = require('./seed');
      await seedDatabase({ exitProcess: false });
    }

    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
      console.log('💾 Data folder: backend/data/ (no MongoDB needed)');
    });
  })().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;
