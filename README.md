# Enout

A modern monorepo built with Turborepo, featuring a NestJS API, Next.js admin dashboard, and Expo mobile app.

## Structure

```
enout/
├── apps/
│   ├── api/          # NestJS API server
│   ├── admin/        # Next.js admin dashboard
│   └── mobile/       # Expo mobile app
├── packages/
│   └── types/        # Shared TypeScript types
└── .github/
    └── workflows/    # GitHub Actions CI/CD
```

## Tech Stack

- **Monorepo**: Turborepo with pnpm workspaces
- **API**: NestJS with TypeScript
- **Admin**: Next.js 14 with App Router, TypeScript, Tailwind CSS
- **Mobile**: Expo with React Native and TypeScript
- **Shared**: TypeScript types package
- **Linting**: ESLint + Prettier
- **Git Hooks**: Husky with lint-staged
- **CI/CD**: GitHub Actions

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 8+

### Installation

```bash
# Install dependencies
pnpm -w i

# Setup git hooks
pnpm prepare
```

### Development

```bash
# Start all apps in development mode
pnpm dev

# Start specific app
pnpm --filter @enout/api dev
pnpm --filter @enout/admin dev
pnpm --filter @enout/mobile dev
```

### Building

```bash
# Build all apps
pnpm build

# Build specific app
pnpm --filter @enout/api build
pnpm --filter @enout/admin build
```

### Testing

```bash
# Run all tests
pnpm test

# Run tests for specific app
pnpm --filter @enout/api test
```

### Linting

```bash
# Lint all apps
pnpm lint

# Format code
pnpm format
```

## Apps

### API (Port 3001)
- NestJS REST API
- Health check endpoint
- Shared types integration

### Admin Dashboard (Port 3000)
- Next.js 14 with App Router
- Tailwind CSS styling
- API status monitoring

### Mobile App
- Expo managed workflow
- React Native with TypeScript
- Shared types integration

## Packages

### @enout/types
Shared TypeScript types used across all applications.

## CI/CD

GitHub Actions workflow automatically:
- Installs dependencies with pnpm cache
- Runs linting and type checking
- Builds all applications
- Runs tests

## Scripts

- `pnpm dev` - Start development servers
- `pnpm build` - Build all applications
- `pnpm test` - Run all tests
- `pnpm lint` - Lint all code
- `pnpm format` - Format all code
- `pnpm clean` - Clean build artifacts
