#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Enout Mobile App (Standalone Mode)');
console.log('Working directory:', process.cwd());

// Set environment variables for standalone mode
const env = { ...process.env };
env.EXPO_PUBLIC_USE_MOBILE_MOCKS = 'true';
env.NODE_ENV = 'development';
env.EXPO_USE_FAST_RESOLVER = 'true';

// Remove any workspace-related environment variables
delete env.PNPM_SCRIPT_SRC_DIR;
delete env.npm_config_workspace_dir;

console.log('Environment configured:');
console.log('  EXPO_PUBLIC_USE_MOBILE_MOCKS:', env.EXPO_PUBLIC_USE_MOBILE_MOCKS);
console.log('  Working from:', __dirname);

// Start Expo with explicit configuration
const expoArgs = [
  'start',
  '--clear',
  '--lan',
  '--reset-cache',
  '--max-workers', '1',
];

console.log('Starting Expo with args:', expoArgs);

const child = spawn('npx', ['expo', ...expoArgs], {
  cwd: __dirname,
  env: env,
  stdio: 'inherit',
});

child.on('close', (code) => {
  console.log(`Expo process exited with code ${code}`);
  process.exit(code);
});

child.on('error', (err) => {
  console.error('Failed to start Expo:', err);
  process.exit(1);
});

// Handle process termination
process.on('SIGINT', () => {
  console.log('\nShutting down Expo...');
  child.kill('SIGINT');
});

process.on('SIGTERM', () => {
  console.log('\nTerminating Expo...');
  child.kill('SIGTERM');
});
