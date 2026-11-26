const { connectDatabase } = require('../config/database');
const User = require('../models/User');
const { USER_ROLES, USER_STATUS } = require('./constants');
const path = require('node:path');

async function ensureDatabaseSeeded() {
  const adminExists = await User.findOne({ role: USER_ROLES.ADMIN, status: USER_STATUS.ACTIVE });
  if (adminExists) {
    console.log('[Seed] Database already seeded, skipping auto-seed');
    return false;
  }

  console.log('[Seed] No admin user found, running auto-seed...');
  
  const seedScriptPath = path.resolve(__dirname, '../../scripts/init-official-ctut-workspace.js');
  const { spawn } = require('node:child_process');
  await new Promise((resolve, reject) => {
    const child = spawn('node', [seedScriptPath], {
      cwd: process.cwd(),
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'development' },
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Seed script exited with code ${code}`));
    });
    child.on('error', reject);
  });
  
  console.log('[Seed] Auto-seed completed');
  return true;
}

module.exports = { ensureDatabaseSeeded };