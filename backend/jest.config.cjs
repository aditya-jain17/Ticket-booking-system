module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  setupFiles: ["dotenv/config"],
  testTimeout: 30000,
  maxWorkers: 1,

  collectCoverageFrom: [
    "src/**/*.ts",
    "!src/server.ts",
    "!src/seed/index.ts",
    "!src/**/*.d.ts",
  ],
  coverageDirectory: "reports/coverage",
  coverageReporters: ["text", "text-summary", "html", "lcov"],
  coverageThreshold: {
    "./src/services/": { lines: 90, branches: 90 },
    "./src/repositories/": { lines: 90, branches: 90 },
  },

  reporters: [
    "default",
    ["jest-junit", { outputDirectory: "reports", outputName: "junit.xml" }],
  ],
};