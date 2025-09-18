#!/usr/bin/env node

// Force QR code display in any terminal environment
const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 FORCING EXPO DEV SERVER WITH QR CODE...\n');

// Set environment variables to force interactive mode
const env = {
  ...process.env,
  CI: 'false',
  TERM: 'xterm-256color',
  FORCE_COLOR: '1',
  NO_COLOR: undefined,
  EXPO_CLI_NONINTERACTIVE: undefined,
  EXPO_NO_QR: undefined,
};

// Remove any variables that might disable QR
delete env.EXPO_CLI_NONINTERACTIVE;
delete env.EXPO_NO_QR;
delete env.NO_COLOR;

const projectRoot = process.cwd();
console.log(`📁 Project root: ${projectRoot}`);

// Start Expo with forced settings
const expoArgs = [
  'start',
  '--lan',
  '--clear'
];

console.log(`🎯 Running: npx expo ${expoArgs.join(' ')}`);
console.log('🔧 Environment overrides:');
console.log(`   CI=${env.CI}`);
console.log(`   TERM=${env.TERM}`);
console.log(`   FORCE_COLOR=${env.FORCE_COLOR}\n`);

const expoProcess = spawn('npx', ['expo', ...expoArgs], {
  stdio: 'inherit',
  env,
  cwd: projectRoot,
});

expoProcess.on('error', (error) => {
  console.error('❌ Failed to start Expo:', error);
  process.exit(1);
});

expoProcess.on('close', (code) => {
  console.log(`\n📱 Expo dev server exited with code ${code}`);
  process.exit(code);
});

// Handle Ctrl+C gracefully
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down Expo dev server...');
  expoProcess.kill('SIGINT');
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Terminating Expo dev server...');
  expoProcess.kill('SIGTERM');
});
