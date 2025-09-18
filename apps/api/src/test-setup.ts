import { PrismaService } from './prisma.service';

// Global test setup
let prismaService: PrismaService;

export async function setupTestDatabase() {
  // Set test environment variables with fallbacks that match .env.test
  process.env.NODE_ENV = process.env.NODE_ENV || 'test';
  process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://enout:enout@localhost:5434/enout_test_db?schema=public";
  process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_change_me';
  process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_change_me';
  process.env.EMAIL_FROM = process.env.EMAIL_FROM || 'no-reply@enout.test';
  process.env.SMTP_HOST = process.env.SMTP_HOST || 'localhost';
  process.env.SMTP_PORT = process.env.SMTP_PORT || '2525';
  process.env.SMTP_USER = process.env.SMTP_USER || '';
  process.env.SMTP_PASS = process.env.SMTP_PASS || '';
  
  prismaService = new PrismaService();
  
  try {
    await prismaService.onModuleInit();
    console.log('✅ Test database connected');
    
    // Clean up any existing test data
    try {
      await prismaService.oTP.deleteMany({});
      await prismaService.refreshToken.deleteMany({});
      await prismaService.user.deleteMany({});
      await prismaService.eventAttendee.deleteMany({});
      await prismaService.event.deleteMany({});
    } catch (cleanupError) {
      console.warn('⚠️ Could not clean up test data:', cleanupError.message);
    }
    
    return prismaService;
  } catch (error) {
    console.warn('⚠️ Database connection failed:', error.message);
    console.log('📝 Please ensure PostgreSQL is running with the correct credentials:');
    console.log('   - Host: localhost:5434');
    console.log('   - User: enout');
    console.log('   - Password: enout');
    console.log('   - Database: enout_test_db');
    console.log('   Or update DATABASE_URL in apps/api/.env.test');
    return null;
  }
}

export async function teardownTestDatabase() {
  if (prismaService) {
    try {
      await prismaService.onModuleDestroy();
    } catch (error) {
      console.warn('⚠️ Error during database teardown:', error.message);
    }
  }
}
