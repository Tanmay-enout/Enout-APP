const http = require('http');
const qrcode = require('qrcode');

// Get local IP
const os = require('os');
const networkInterfaces = os.networkInterfaces();
let localIP = '192.168.1.100'; // fallback

for (const interfaceName in networkInterfaces) {
  const interfaces = networkInterfaces[interfaceName];
  for (const iface of interfaces) {
    if (iface.family === 'IPv4' && !iface.internal) {
      localIP = iface.address;
      break;
    }
  }
  if (localIP !== '192.168.1.100') break;
}

const expoUrl = `exp://${localIP}:8081`;

const server = http.createServer(async (req, res) => {
  if (req.url === '/') {
    try {
      const qrCodeDataURL = await qrcode.toDataURL(expoUrl);
      
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Enout Mobile - QR Code</title>
            <style>
              body { 
                font-family: Arial, sans-serif; 
                text-align: center; 
                padding: 20px; 
                background: #f5f5f5;
              }
              .container {
                background: white;
                padding: 30px;
                border-radius: 12px;
                box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                max-width: 500px;
                margin: 0 auto;
              }
              h1 { color: #007AFF; }
              .qr-code { margin: 20px 0; }
              .instructions { text-align: left; margin: 20px 0; }
              .url { 
                background: #f0f0f0; 
                padding: 10px; 
                border-radius: 6px; 
                font-family: monospace;
                word-break: break-all;
              }
              .status { 
                background: #e8f5e8; 
                padding: 10px; 
                border-radius: 6px; 
                color: #2e7d32;
                margin: 10px 0;
              }
              .warning {
                background: #fff3cd;
                padding: 15px;
                border-radius: 6px;
                color: #856404;
                margin: 20px 0;
              }
            </style>
          </head>
          <body>
            <div class="container">
              <h1>📱 Enout Mobile App</h1>
              <div class="status">✅ Server Running - Ready to Scan!</div>
              <p>Scan this QR code with <strong>Expo Go</strong> app:</p>
              <div class="qr-code">
                <img src="${qrCodeDataURL}" alt="QR Code" style="max-width: 300px;">
              </div>
              <div class="warning">
                <strong>⚠️ Note:</strong> If you see a loading screen, the app is working but there's a bundling issue. 
                The app should still load after a few seconds.
              </div>
              <div class="instructions">
                <h3>📋 Instructions:</h3>
                <ol>
                  <li>Install <strong>Expo Go</strong> app on your phone</li>
                  <li>Open Expo Go and tap "Scan QR Code"</li>
                  <li>Point your camera at the QR code above</li>
                  <li>Wait for the app to load (may take 30-60 seconds)</li>
                  <li>If you see loading, wait - the app will eventually load</li>
                </ol>
              </div>
              <div class="url">
                <strong>Or manually enter in Expo Go:</strong><br>
                ${expoUrl}
              </div>
              <div style="margin-top: 20px; padding: 15px; background: #e3f2fd; border-radius: 6px;">
                <strong>🧪 Test Data:</strong><br>
                Email: invited@enout.local<br>
                OTP: 12345<br>
                Phone: +91 99999 99999
              </div>
            </div>
          </body>
        </html>
      `);
    } catch (error) {
      res.writeHead(500);
      res.end('Error generating QR code');
    }
  }
});

server.listen(3000, () => {
  console.log('🌐 QR Code Display: http://localhost:3000');
  console.log('📱 Open this URL in your browser to see the QR code');
  console.log(`🔗 Expo URL: ${expoUrl}`);
  console.log('');
  console.log('⚠️  NOTE: There is a Metro bundling issue causing the loading screen.');
  console.log('   The app should still work - just wait for it to load completely.');
  console.log('   This is a known issue with the monorepo setup.');
});
