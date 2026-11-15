const fs = require('fs');
const path = require('path');
const { spawn, spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const children = [];

const runNpm = (args, cwd) => {
  const result = spawnSync(`npm ${args.join(' ')}`, {
    cwd,
    stdio: 'inherit',
    shell: true
  });
  if (result.status !== 0) {
    process.exit(result.status || 1);
  }
};

const ensureInstalled = (dir, label) => {
  const modules = path.join(dir, 'node_modules');
  if (!fs.existsSync(modules)) {
    console.log(`📦 Installing ${label} dependencies...`);
    runNpm(['install'], dir);
  }
};

const startProcess = (label, command, cwd) => {
  console.log(`▶ Starting ${label}...`);
  const child = spawn(command, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env: process.env
  });

  child.on('exit', (code, signal) => {
    if (signal) {
      console.log(`⏹  ${label} stopped (${signal})`);
    } else if (code && code !== 0) {
      console.error(`❌ ${label} exited with code ${code}`);
      shutdown(code);
    }
  });

  children.push(child);
  return child;
};

const shutdown = (code = 0) => {
  for (const child of children) {
    if (!child.killed) {
      try {
        child.kill('SIGTERM');
      } catch {}
    }
  }
  process.exit(code);
};

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

console.log('🏠 Hostel Management — local mode (file database, no MongoDB)\n');

runNpm(['run', 'setup:env'], root);

ensureInstalled(root, 'root');
ensureInstalled(path.join(root, 'backend'), 'backend');
ensureInstalled(path.join(root, 'frontend'), 'frontend');

console.log('\n🚀 Starting backend + frontend...\n');
console.log('   Frontend: http://localhost:5173');
console.log('   Backend:  http://localhost:5050');
console.log('   Demo login: admin@hostel.com / Password123\n');

startProcess('backend', 'npm start', path.join(root, 'backend'));
startProcess('frontend', 'npm run dev', path.join(root, 'frontend'));
