module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  clearMocks: true,
  setupFiles: [
  "dotenv/config",
  "<rootDir>/tests/setup.ts",
],
  testTimeout: 30000,
  maxWorkers: 1,
  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts",
  ],
};