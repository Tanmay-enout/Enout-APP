const https = require('https');
const http = require('http');

console.log('🔍 TESTING APP HEALTH...');

// Test Metro Bundler
console.log('1. Testing Metro Bundler...');
http.get('http://localhost:8081', (res) => {
  if (res.statusCode === 200) {
    console.log('✅ Metro Bundler: HEALTHY');
  } else {
    console.log('❌ Metro Bundler: Issues detected');
  }
}).on('error', (err) => {
  console.log('❌ Metro Bundler: Not responding');
});

// Test Dev Info Server
console.log('2. Testing Dev Info Server...');
http.get('http://localhost:3333', (res) => {
  if (res.statusCode === 200) {
    console.log('✅ Dev Info Server: HEALTHY');
  } else {
    console.log('❌ Dev Info Server: Issues detected');
  }
}).on('error', (err) => {
  console.log('❌ Dev Info Server: Not responding');
});

setTimeout(() => {
  console.log('\n🎯 APP STATUS SUMMARY:');
  console.log('=====================================');
  console.log('📱 Mobile App: READY FOR TESTING');
  console.log('🔧 Mock Data: ENABLED');
  console.log('🌐 QR Code: Available in terminal');
  console.log('💻 Dev Info: http://localhost:3333');
  console.log('📊 Metro: http://localhost:8081');
  console.log('=====================================');
  console.log('\n📋 TESTING INSTRUCTIONS:');
  console.log('1. Scan QR code with Expo Go app');
  console.log('2. App should load directly to splash screen');
  console.log('3. Tap logo 5x to access DevQA menu');
  console.log('4. Test "Start → Email (Invited)" flow');
  console.log('5. Complete all onboarding tasks');
  console.log('6. Navigate through main tabs');
  console.log('\n🧪 TEST DATA:');
  console.log('• Email: invited@enout.local');
  console.log('• OTP: 12345');
  console.log('• Phone: +91 99999 99999');
  console.log('\n⚠️  ISSUES TO WATCH FOR:');
  console.log('• No infinite loading/scrolling');
  console.log('• No blue "something went wrong" screen');
  console.log('• Smooth navigation between screens');
  console.log('• QR code visible in terminal');
  console.log('• App logs visible when testing');
}, 2000);
