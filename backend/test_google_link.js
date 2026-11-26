require('dotenv').config({ path: require('path').resolve(__dirname, '.env') });
const mongoose = require('mongoose');
const User = require('./src/models/User');
const { USER_ROLES, USER_STATUS, AUTH_PROVIDERS } = require('./src/utils/constants');
const StudentWhitelist = require('./src/models/StudentWhitelist');

async function test() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('DB connected');
  
  // Add to whitelist
  await StudentWhitelist.findOneAndUpdate(
    { email: 'test.link.existing@student.ctuet.edu.vn' },
    { email: 'test.link.existing@student.ctuet.edu.vn', studentId: '9999996', fullName: 'Test Link Existing', className: 'TEST', faculty: 'Test', advisorEmail: 'test@ctuet.edu.vn', isImported: true },
    { upsert: true }
  );
  
  // Create a LOCAL user (has password, no googleId)
  const testEmail = 'test.link.existing@student.ctuet.edu.vn';
  await User.deleteOne({ email: testEmail });
  
  const localUser = new User({
    email: testEmail,
    authProvider: AUTH_PROVIDERS.LOCAL,
    role: USER_ROLES.STUDENT,
    systemRole: USER_ROLES.STUDENT,
    status: USER_STATUS.ACTIVE,
    isEmailVerified: true,
    fullName: 'Test Link Existing',
    studentId: '9999996',
    password: 'Ctut@2026',
  });
  await localUser.save();
  console.log('Created LOCAL user:', testEmail);
  
  const user = await User.findOne({ email: testEmail }).select('+password');
  console.log('  authProvider:', user.authProvider);
  console.log('  googleId:', user.googleId);
  console.log('  has password:', !!user.password);
  
  // Check the findOne query used in loginWithGoogle
  console.log('\nChecking loginWithGoogle findOne query...');
  const existingUser = await User.findOne({ 
    $or: [{ googleId: 'google-new-123' }, { email: testEmail }] 
  });
  console.log('  Found user:', !!existingUser);
  if (existingUser) {
    console.log('  User email:', existingUser.email);
    console.log('  User googleId:', existingUser.googleId);
    console.log('  User authProvider:', existingUser.authProvider);
    console.log('  User has password:', !!existingUser.password);
    console.log('  -> This would link googleId to existing account, keeping role and password');
  }
  
  await mongoose.disconnect();
}
test().catch(e => { console.error(e); process.exit(1); });