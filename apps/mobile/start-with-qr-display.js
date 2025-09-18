const { spawn } = require('child_process');
const http = require('http');
const path = require('path');

console.log('🚀 STARTING EXPO WITH ENHANCED QR DISPLAY...');

const env = { ...process.env };
env.EXPO_PUBLIC_USE_MOBILE_MOCKS = 'true';
env.CI = 'false';
env.TERM = 'xterm-256color';
env.FORCE_COLOR = '1';
delete env.NO_COLOR;

console.log('🔧 Environment configured:');
console.log(`   EXPO_PUBLIC_USE_MOBILE_MOCKS=${env.EXPO_PUBLIC_USE_MOBILE_MOCKS}`);
console.log(`   CI=${env.CI}`);
console.log(`   TERM=${env.TERM}`);

// Start Expo
const expoArgs = ['start', '--lan', '--clear'];
console.log(`🎯 Running: npx expo ${expoArgs.join(' ')}`);

const child = spawn('npx', ['expo', ...expoArgs], {
  cwd: process.cwd(),
  env: env,
  stdio: ['inherit', 'pipe', 'pipe'],
});

let qrCodeDetected = false;
let expoUrl = '';

// Handle stdout
child.stdout.on('data', (data) => {
  const output = data.toString();
  process.stdout.write(output);
  
  // Look for QR code or connection URL
  if (output.includes('exp://') && !qrCodeDetected) {
    const urlMatch = output.match(/exp:\/\/[^\s]+/);
    if (urlMatch) {
      expoUrl = urlMatch[0];
      qrCodeDetected = true;
      console.log('\n🎉 EXPO URL DETECTED:', expoUrl);
      console.log('📱 Scan the QR code above or use this URL in Expo Go app');
    }
  }
  
  // Look for Metro bundler ready
  if (output.includes('Metro') && output.includes('waiting')) {
    console.log('✅ Metro Bundler is ready!');
  }
  
  // Look for successful bundle
  if (output.includes('bundle') && (output.includes('success') || output.includes('completed'))) {
    console.log('✅ Bundle completed successfully!');
  }
});

// Handle stderr
child.stderr.on('data', (data) => {
  const error = data.toString();
  if (!error.includes('warn') && !error.includes('deprecated')) {
    console.error('❌ Error:', error);
  } else {
    process.stderr.write(error);
  }
});

child.on('close', (code) => {
  console.log(`📱 Expo dev server exited with code ${code}`);
  process.exit(code);
});

child.on('error', (err) => {
  console.error('❌ Failed to start Expo dev server:', err);
  process.exit(1);
});

// Create a simple web server to display connection info
const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <html>
        <head><title>Enout Mobile - Dev Server</title></head>
        <body style="font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5;">
          <h1 style="color: #007AFF;">📱 Enout Mobile App</h1>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h2>🚀 Development Server Running</h2>
            <p><strong>Status:</strong> <span style="color: green;">Active</span></p>
            <p><strong>Metro Bundler:</strong> <a href="http://localhost:8081" target="_blank">http://localhost:8081</a></p>
            ${expoUrl ? `<p><strong>Expo URL:</strong> <code>${expoUrl}</code></p>` : ''}
          </div>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>📋 Testing Instructions</h3>
            <ol>
              <li>Open <strong>Expo Go</strong> app on your phone</li>
              <li>Scan the QR code in terminal or enter the Expo URL</li>
              <li>Tap the logo <strong>5 times</strong> on splash to access DevQA menu</li>
              <li>Use "Start → Email (Invited)" to test the full flow</li>
            </ol>
          </div>
          <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3>🧪 Mock Test Data</h3>
            <ul>
              <li><strong>Email:</strong> invited@enout.local</li>
              <li><strong>OTP:</strong> 12345</li>
              <li><strong>Phone:</strong> +91 99999 99999</li>
              <li><strong>Event:</strong> Phuket Offsite</li>
            </ul>
          </div>
        </body>
      </html>
    `);
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

server.listen(3333, () => {
  console.log('🌐 Dev info server running at http://localhost:3333');
});
