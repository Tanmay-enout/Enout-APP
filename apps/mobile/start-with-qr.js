#!/usr/bin/env node

const { spawn } = require('child_process');
const http = require('http');
const os = require('os');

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

console.log('🚀 Starting Expo with QR Code Server...\n');

// QR Code web server
const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/html' });
  res.end(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Expo QR - Minimal Test</title>
      <style>
        body { font-family: Arial; text-align: center; padding: 50px; }
        .container { max-width: 500px; margin: 0 auto; }
        h1 { color: #007AFF; }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>📱 Expo QR Code - Minimal Test</h1>
        <div id="qrcode"></div>
        <p><strong>URL:</strong> ${expoURL}</p>
        <p>This is testing the absolute minimal version with just "Hello Enout!"</p>
      </div>
      <script src="https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js"></script>
      <script>
        QRCode.toCanvas(document.getElementById('qrcode'), '${expoURL}', { width: 256 });
      </script>
    </body>
    </html>
  `);
});

server.listen(3333, () => {
  console.log('🌐 QR Server: http://localhost:3333');
  console.log(`📱 Expo URL: ${expoURL}\n`);
});

// Start Expo
const expo = spawn('npx', ['expo', 'start', '--clear', '--lan'], {
  stdio: 'inherit',
  env: { ...process.env, CI: 'false' }
});

expo.on('error', (err) => {
  console.error('❌ Expo failed:', err);
  process.exit(1);
});

const cleanup = () => {
  server.close();
  expo.kill();
  process.exit(0);
};

process.on('SIGINT', cleanup);
process.on('SIGTERM', cleanup);
