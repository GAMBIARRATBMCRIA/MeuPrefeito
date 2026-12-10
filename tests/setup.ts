// Set test env vars before any app module is imported
// dotenv.config() in src/config/env.ts does NOT override pre-existing process.env vars
process.env['DATABASE_URL'] = 'file:./test.db';
process.env['JWT_SECRET'] = 'test-jwt-secret-32-chars-min-ok!!';
process.env['JWT_EXPIRES_IN'] = '1h';
process.env['VALIDATION_THRESHOLD'] = '2';
process.env['UPLOAD_MAX_SIZE_MB'] = '5';
process.env['NODE_ENV'] = 'test';
process.env['PORT'] = '3001';
