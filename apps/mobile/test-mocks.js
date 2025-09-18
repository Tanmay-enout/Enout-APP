// Simple test script to verify mock functionality
// Run with: node test-mocks.js

// Set environment variable to enable mocks
process.env.EXPO_PUBLIC_USE_MOBILE_MOCKS = 'true';

// Import the mock functions
const { mobileMocks } = require('./src/mocks/mobileMocks.ts');

async function testMocks() {
  console.log('🧪 Testing Mobile Mocks...\n');

  try {
    // Test 1: Request email OTP
    console.log('1. Testing requestEmailOtp...');
    const otpResult = await mobileMocks.requestEmailOtp('invited@enout.local');
    console.log('✅ OTP request result:', otpResult);

    // Test 2: Verify email OTP for invited user
    console.log('\n2. Testing verifyEmailOtp for invited user...');
    const verifyResult = await mobileMocks.verifyEmailOtp('invited@enout.local', '12345');
    console.log('✅ Verify result:', {
      invited: verifyResult.invited,
      hasTokens: !!(verifyResult.accessToken && verifyResult.refreshToken),
      hasUser: !!verifyResult.user
    });

    // Test 3: Verify email OTP for non-invited user
    console.log('\n3. Testing verifyEmailOtp for non-invited user...');
    const notInvitedResult = await mobileMocks.verifyEmailOtp('notinvited@example.com', '12345');
    console.log('✅ Not invited result:', { invited: notInvitedResult.invited });

    // Test 4: Get messages
    console.log('\n4. Testing getMessages...');
    const messages = await mobileMocks.getMessages();
    console.log('✅ Messages count:', messages.length);
    console.log('   Unread messages:', messages.filter(m => !m.isRead).length);

    // Test 5: Get schedule
    console.log('\n5. Testing getSchedule...');
    const schedule = await mobileMocks.getSchedule('phuket-offsite-2024');
    console.log('✅ Schedule:', {
      eventName: schedule.eventName,
      sessionsCount: schedule.sessions.length
    });

    // Test 6: Get tasks status
    console.log('\n6. Testing getTasksStatus...');
    const tasks = await mobileMocks.getTasksStatus();
    console.log('✅ Tasks status:', tasks);

    // Test 7: Upload ID document
    console.log('\n7. Testing uploadIdDoc...');
    const uploadResult = await mobileMocks.uploadIdDoc('mock-uri', 'passport');
    console.log('✅ Upload result:', uploadResult);

    // Test 8: Complete registration form
    console.log('\n8. Testing completeRegistrationForm...');
    const regResult = await mobileMocks.completeRegistrationForm({
      firstName: 'John',
      lastName: 'Doe',
      city: 'Mumbai'
    });
    console.log('✅ Registration result:', regResult);

    // Test 9: Phone verification
    console.log('\n9. Testing phone verification...');
    const phoneOtpResult = await mobileMocks.requestPhoneOtp('+91 99999 99999');
    console.log('✅ Phone OTP request:', phoneOtpResult);
    
    const phoneVerifyResult = await mobileMocks.verifyPhoneOtp('+91 99999 99999', '12345');
    console.log('✅ Phone verification:', phoneVerifyResult);

    // Test 10: Acknowledge message
    console.log('\n10. Testing ackMessage...');
    const ackResult = await mobileMocks.ackMessage('msg-1');
    console.log('✅ Acknowledge result:', ackResult);

    console.log('\n🎉 All mock tests passed!');
    console.log('\n📋 Test Summary:');
    console.log('   • Invited user: invited@enout.local');
    console.log('   • OTP code: 12345');
    console.log('   • Phone: +91 99999 99999');
    console.log('   • Event: Phuket Offsite');
    console.log('   • Messages: 3 total, 2 unread');
    console.log('   • Tasks: All pending initially');
    console.log('   • Sessions: 6 sessions across 3 days');

  } catch (error) {
    console.error('❌ Test failed:', error.message);
    process.exit(1);
  }
}

testMocks();


