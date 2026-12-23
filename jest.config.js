module.exports = {
  preset: 'jest-expo',
  testMatch: ['**/tests/unit/**/*.test.ts', '**/tests/components/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
