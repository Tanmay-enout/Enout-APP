const http = require('http');
const qrcode = require('qrcode');

const server = http.createServer(async (req, res) => {
  if (req.url === '/') {
    // Generate QR code for the Expo URL
    const expoUrl = 'exp://192.168.1.100:8081'; // This will be updated with actual IP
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
          </style>
        </head>
        <body>
          <div class="container">
            <h1>📱 Enout Mobile App</h1>
            <p>Scan this QR code with <strong>Expo Go</strong> app:</p>
            <div class="qr-code">
              <img src="${qrCodeDataURL}" alt="QR Code" style="max-width: 300px;">
            </div>
            <div class="instructions">
              <h3>📋 Instructions:</h3>
              <ol>
                <li>Install <strong>Expo Go</strong> app on your phone</li>
                <li>Open Expo Go and tap "Scan QR Code"</li>
                <li>Point your camera at the QR code above</li>
                <li>Wait for the app to load</li>
                <li>Tap the "Enout" logo 5 times to access DevQA menu</li>
              </ol>
            </div>
            <div class="url">
              <strong>Or manually enter:</strong><br>
              ${expoUrl}
            </div>
            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              If the QR code doesn't work, try the manual URL above in Expo Go.
            </p>
          </div>
        </body>
      </html>
    `);
  }
});

server.listen(3000, () => {
  console.log('🌐 QR Code Display Server running at http://localhost:3000');
  console.log('📱 Open this URL in your browser to see the QR code');
});
