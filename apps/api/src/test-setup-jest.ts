import 'reflect-metadata';

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgresql://enout:enout@localhost:5434/enout_test_db?schema=public";
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test_access_secret_change_me';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test_refresh_secret_change_me';
process.env.EMAIL_FROM = process.env.EMAIL_FROM || 'no-reply@enout.test';
process.env.SMTP_HOST = process.env.SMTP_HOST || 'localhost';
process.env.SMTP_PORT = process.env.SMTP_PORT || '2525';
process.env.SMTP_USER = process.env.SMTP_USER || '';
process.env.SMTP_PASS = process.env.SMTP_PASS || '';
