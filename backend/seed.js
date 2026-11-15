const path = require('path');
const bcrypt = require('bcryptjs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const User = require('./models/User');
const Room = require('./models/Room');
const Maintenance = require('./models/Maintenance');
const Billing = require('./models/Billing');
const Visitor = require('./models/Visitor');
const Notification = require('./models/Notification');

const hash = async (password) => bcrypt.hash(password, 10);

const seedDatabase = async ({ exitProcess = true } = {}) => {
  try {
    console.log('💾 Seeding local file database (backend/data/)...');

    await Promise.all([
      User.deleteMany({}),
      Room.deleteMany({}),
      Maintenance.deleteMany({}),
      Billing.deleteMany({}),
      Visitor.deleteMany({}),
      Notification.deleteMany({})
    ]);

    const password = await hash('Password123');

    const admin = await User.create({
      name: 'Super Admin',
      email: 'admin@hostel.com',
      password,
      role: 'admin',
      contactNumber: '9000000001'
    });

    const staff = await User.create({
      name: 'Riya Staff',
      email: 'staff@hostel.com',
      password,
      role: 'staff',
      contactNumber: '9000000002'
    });

    const rooms = await Room.insertMany([
      { roomNumber: 'A101', capacity: 2, roomType: 'Non-AC', pricePerMonth: 4500, status: 'available', occupants: [] },
      { roomNumber: 'A102', capacity: 2, roomType: 'AC', pricePerMonth: 6500, status: 'available', occupants: [] },
      { roomNumber: 'B201', capacity: 3, roomType: 'Non-AC', pricePerMonth: 4000, status: 'available', occupants: [] },
      { roomNumber: 'B202', capacity: 2, roomType: 'AC', pricePerMonth: 7000, status: 'available', occupants: [] }
    ]);

    const residents = await User.insertMany([
      {
        name: 'Aarav Resident',
        email: 'resident1@hostel.com',
        password,
        role: 'resident',
        contactNumber: '9111111111',
        address: '12 MG Road, Bengaluru',
        guardianName: 'Suresh Kumar',
        emergencyContact: '9222222222',
        bloodGroup: 'B+',
        courseDetails: 'B.Tech CSE 2nd Year',
        assignedRoom: rooms[0]._id
      },
      {
        name: 'Meera Resident',
        email: 'resident2@hostel.com',
        password,
        role: 'resident',
        contactNumber: '9333333333',
        address: '45 Park Street, Pune',
        guardianName: 'Anita Sharma',
        emergencyContact: '9444444444',
        bloodGroup: 'O+',
        courseDetails: 'BBA 1st Year',
        assignedRoom: rooms[0]._id
      },
      {
        name: 'Kabir Resident',
        email: 'resident3@hostel.com',
        password,
        role: 'resident',
        contactNumber: '9555555555',
        address: '78 Lake View, Hyderabad',
        guardianName: 'Ramesh Patel',
        emergencyContact: '9666666666',
        bloodGroup: 'A+',
        courseDetails: 'B.Tech ECE 3rd Year',
        assignedRoom: rooms[1]._id
      },
      {
        name: 'Unassigned Resident',
        email: 'resident4@hostel.com',
        password,
        role: 'resident',
        contactNumber: '9777777777',
        address: '9 Ring Road, Delhi',
        guardianName: 'Neha Verma',
        emergencyContact: '9888888888',
        bloodGroup: 'AB+',
        courseDetails: 'MBA 1st Year',
        assignedRoom: null
      }
    ]);

    rooms[0].occupants = [residents[0]._id, residents[1]._id];
    rooms[0].status = 'full';
    rooms[1].occupants = [residents[2]._id];
    rooms[1].status = 'available';
    await rooms[0].save();
    await rooms[1].save();

    await Maintenance.insertMany([
      {
        resident: residents[0]._id,
        title: 'Leaking bathroom tap',
        description: 'Water is dripping continuously from the washbasin tap.',
        priority: 'Medium',
        status: 'Pending'
      },
      {
        resident: residents[2]._id,
        title: 'AC not cooling',
        description: 'Room AC runs but does not cool properly at night.',
        priority: 'High',
        status: 'In Progress'
      },
      {
        resident: residents[1]._id,
        title: 'Broken study lamp',
        description: 'Study lamp socket is damaged and needs replacement.',
        priority: 'Low',
        status: 'Resolved',
        resolvedAt: new Date().toISOString()
      }
    ]);

    await Billing.insertMany([
      {
        resident: residents[0]._id,
        room: rooms[0]._id,
        month: 'August 2026',
        roomFee: 4500,
        additionalService: 'Laundry',
        additionalAmount: 300,
        discount: 0,
        lateFee: 0,
        totalAmount: 4800,
        status: 'Paid',
        dueDate: '2026-08-10',
        paidAt: '2026-08-08'
      },
      {
        resident: residents[0]._id,
        room: rooms[0]._id,
        month: 'September 2026',
        roomFee: 4500,
        additionalService: '',
        additionalAmount: 0,
        discount: 0,
        lateFee: 100,
        totalAmount: 4600,
        status: 'Pending',
        dueDate: '2026-09-10'
      },
      {
        resident: residents[2]._id,
        room: rooms[1]._id,
        month: 'September 2026',
        roomFee: 6500,
        additionalService: 'WiFi Upgrade',
        additionalAmount: 200,
        discount: 100,
        lateFee: 0,
        totalAmount: 6600,
        status: 'Pending',
        dueDate: '2026-09-12'
      }
    ]);

    await Visitor.insertMany([
      {
        visitorName: 'Rohit Sharma',
        visitorPhone: '9811112233',
        visitorIdType: 'Aadhaar',
        visitorIdNumber: 'XXXX-1111',
        purpose: 'Family visit',
        vehicleNumber: 'KA01AB1234',
        notes: 'Evening visit',
        hostResident: residents[0]._id,
        registeredBy: staff._id,
        checkInTime: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        status: 'Checked In'
      },
      {
        visitorName: 'Delivery Partner',
        visitorPhone: '9822223344',
        visitorIdType: 'Other',
        purpose: 'Food delivery',
        hostResident: residents[2]._id,
        registeredBy: residents[2]._id,
        checkInTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        checkOutTime: new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString(),
        status: 'Checked Out'
      }
    ]);

    await Notification.insertMany([
      {
        recipient: residents[0]._id,
        title: 'Welcome to HostelCore',
        message: 'Your room A101 has been assigned. Enjoy your stay!',
        type: 'room'
      },
      {
        recipient: residents[0]._id,
        title: 'Bill Reminder',
        message: 'Your September 2026 bill is pending. Please pay before the due date.',
        type: 'billing'
      },
      {
        recipient: residents[2]._id,
        title: 'Maintenance Update',
        message: 'Your AC repair request is now In Progress.',
        type: 'maintenance'
      },
      {
        recipient: residents[0]._id,
        title: 'Visitor Checked In',
        message: 'Rohit Sharma has been checked in to visit you.',
        type: 'visitor'
      }
    ]);

    console.log('\n🎉 Local seed completed!\n');
    console.log('════════════════════════════════════════');
    console.log(' DEMO LOGINS (password for all):');
    console.log(' Password123');
    console.log('────────────────────────────────────────');
    console.log(' Admin   : admin@hostel.com');
    console.log(' Staff   : staff@hostel.com');
    console.log(' Resident: resident1@hostel.com');
    console.log('════════════════════════════════════════\n');

    if (exitProcess) process.exit(0);
    return { admin, staff, residents, rooms };
  } catch (error) {
    console.error('❌ Seed failed:', error);
    if (exitProcess) process.exit(1);
    throw error;
  }
};

if (require.main === module) {
  seedDatabase({ exitProcess: true });
}

module.exports = { seedDatabase };
