module.exports = {
  displayName: 'e2e tests',
  testEnvironment: 'node',
  rootDir: './src',
  testRegex: '.e2e-spec.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: [
    '**/*.(t|j)s',
  ],
  coverageDirectory: '../coverage',
  setupFilesAfterEnv: ['<rootDir>/test-setup-jest.ts'],
  moduleFileExtensions: ['js', 'json', 'ts'],
  testTimeout: 30000,
};
