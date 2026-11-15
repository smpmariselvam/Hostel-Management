const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');

const copies = [
  {
    from: path.join(root, 'backend', '.env.example'),
    to: path.join(root, 'backend', '.env'),
    label: 'backend/.env'
  },
  {
    from: path.join(root, 'frontend', '.env.example'),
    to: path.join(root, 'frontend', '.env'),
    label: 'frontend/.env'
  }
];

let created = 0;
let skipped = 0;

for (const item of copies) {
  if (!fs.existsSync(item.from)) {
    console.error(`Missing template: ${item.from}`);
    process.exit(1);
  }

  if (fs.existsSync(item.to)) {
    console.log(`⏭  Skipped ${item.label} (already exists)`);
    skipped += 1;
    continue;
  }

  fs.copyFileSync(item.from, item.to);
  console.log(`✅ Created ${item.label}`);
  created += 1;
}

console.log(`\nDone. Created: ${created}, Skipped: ${skipped}`);
console.log('Local mode uses file storage in backend/data/ (MongoDB not required).');
