import { loadEnv } from "../../src/config/env";

const valid = {
  MONGO_URI: "mongodb://localhost:27017/ticketnest",
  JWT_SECRET: "a-long-random-secret-1234",
};

describe("loadEnv", () => {
  it("returns typed config with defaults", () => {
    expect(loadEnv(valid)).toEqual({
      mongoUri: valid.MONGO_URI,
      jwtSecret: valid.JWT_SECRET,
      port: 5000,
      corsOrigin: "http://localhost:5173",
    });
  });

  it("coerces PORT from a string and accepts a custom CORS_ORIGIN", () => {
    const env = loadEnv({ ...valid, PORT: "4000", CORS_ORIGIN: "https://app.example.com" });
    expect(env.port).toBe(4000);
    expect(env.corsOrigin).toBe("https://app.example.com");
  });

  it("throws naming MONGO_URI when it is missing", () => {
    expect(() => loadEnv({ JWT_SECRET: valid.JWT_SECRET })).toThrow(/MONGO_URI/);
  });

  it("throws naming JWT_SECRET when it is missing", () => {
    expect(() => loadEnv({ MONGO_URI: valid.MONGO_URI })).toThrow(/JWT_SECRET/);
  });

  it("rejects a JWT_SECRET shorter than 16 characters", () => {
    expect(() => loadEnv({ ...valid, JWT_SECRET: "short" })).toThrow(/JWT_SECRET/);
  });

  it.each([["abc"], ["0"], ["70000"], ["-1"]])("rejects invalid PORT %s", (port) => {
    expect(() => loadEnv({ ...valid, PORT: port })).toThrow(/PORT/);
  });

  it("reports every problem at once", () => {
    expect(() => loadEnv({})).toThrow(/MONGO_URI[\s\S]*JWT_SECRET|JWT_SECRET[\s\S]*MONGO_URI/);
  });
});