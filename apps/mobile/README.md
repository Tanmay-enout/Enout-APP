# Enout Mobile

React Native mobile app built with Expo Router.

## Dev Quickstart

### Start with QR code (LAN mode)
```bash
pnpm --filter enout-mobile dev:cursor
```

### Start with tunnel (for restrictive networks)
```bash
pnpm --filter enout-mobile dev:cursor:tunnel
```

### Direct simulator launch
```bash
# iOS simulator
pnpm --filter enout-mobile dev:cursor:ios

# Android emulator
pnpm --filter enout-mobile dev:cursor:android
```

### Tips
- **Resize your terminal** if the Expo TUI doesn't render properly
- Press `i` to open iOS simulator, `a` for Android emulator
- Press `r` to reload the app, `m` to toggle menu
- **Ignore the white page at http://localhost:8081** - that's the Metro web bundle, not DevTools
- The QR code and interactive commands appear directly in your terminal
- If you encounter port conflicts, the scripts automatically clean up ports 8081 and 19000-19006
