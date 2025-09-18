#!/usr/bin/env node

const http = require('http');
const { execSync, spawn } = require('child_process');
const os = require('os');

// Get local IP address
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

const localIP = getLocalIP();
const expoURL = `exp://${localIP}:8081`;

console.log('\n🚀 STARTING EXPO WITH WEB QR CODE GENERATOR...\n');

// Create a simple web server that shows QR code
const server = http.createServer((req, res) => {
  if (req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Expo QR Code</title>
        <style>
          body { 
            font-family: Arial, sans-serif; 
            text-align: center; 
            padding: 50px;
            background: #f0f0f0;
          }
          .container {
            background: white;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
            display: inline-block;
          }
          h1 { color: #007AFF; }
          .url { 
            background: #f8f8f8; 
            padding: 10px; 
            border-radius: 5px; 
            margin: 20px 0;
            font-family: monospace;
          }
          .instructions {
            margin-top: 30px;
            text-align: left;
            background: #e8f4ff;
            padding: 20px;
            border-radius: 5px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>📱 Expo Development Server</h1>
          <div id="qrcode"></div>
          <div class="url">
            <strong>Connection URL:</strong><br>
            ${expoURL}
          </div>
          <div class="instructions">
            <h3>📋 Instructions:</h3>
            <ol>
              <li><strong>Android:</strong> Open Expo Go app → Scan QR code above</li>
              <li><strong>iOS:</strong> Open Camera app → Point at QR code → Tap notification</li>
              <li><strong>Manual:</strong> Open Expo Go → Enter URL manually: <code>${expoURL}</code></li>
            </ol>
            <p><strong>Note:</strong> Make sure your phone is on the same WiFi network!</p>
          </div>
        </div>
        
        <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
        <script>
          QRCode.toCanvas(document.getElementById('qrcode'), '${expoURL}', {
            width: 256,
            margin: 2,
            color: {
              dark: '#000000',
              light: '#FFFFFF'
            }
          });
        </script>
      </body>
      </html>
    `);
  } else {
    res.writeHead(404);
    res.end('Not Found');
  }
});

// Start the QR web server
server.listen(3333, () => {
  console.log('🌐 QR Code Web Server running at: http://localhost:3333');
  console.log(`📱 Expo URL: ${expoURL}`);
  console.log('\n📋 INSTRUCTIONS:');
  console.log('1. Open http://localhost:3333 in your browser');
  console.log('2. Scan the QR code with Expo Go (Android) or Camera (iOS)');
  console.log('3. Or manually enter the URL in Expo Go app\n');
});

// Start Expo dev server
console.log('🚀 Starting Expo development server...\n');

const env = {
  ...process.env,
  CI: 'false',
  TERM: 'xterm-256color',
  FORCE_COLOR: '1',
};

const expoProcess = spawn('npx', ['expo', 'start', '--lan', '--clear'], {
  stdio: 'inherit',
  env,
  cwd: process.cwd(),
});

expoProcess.on('error', (error) => {
  console.error('❌ Failed to start Expo:', error);
  process.exit(1);
});

// Handle cleanup
const cleanup = () => {
  console.log('\n🛑 Shutting down servers...');
  server.close();
  expoProcess.kill('SIGINT');
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
