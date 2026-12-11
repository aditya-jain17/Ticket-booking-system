import jwt from "jsonwebtoken";
import type { Request, Response } from "express";
import { authenticate, requireRole } from "../../src/middleware/auth";

const SECRET = "test-secret";

const makeReq = (headers: Record<string, string> = {}, user?: unknown): Request =>
  ({ headers, user } as unknown as Request);

const res = {} as Response;

describe("authenticate", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = SECRET;
  });

  it("rejects a missing Authorization header with 401 UNAUTHORIZED", () => {
    const next = jest.fn();
    authenticate(makeReq(), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });

  it("rejects a token without a user ID", () => {
  const token = jwt.sign({ role: "USER" }, SECRET);
  const next = jest.fn();

  authenticate(
    makeReq({ authorization: `Bearer ${token}` }),
    res,
    next
  );

  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({
      statusCode: 401,
      code: "UNAUTHORIZED",
    })
  );
});

it("rejects a token with an invalid role", () => {
  const token = jwt.sign(
    { sub: "u1", role: "INVALID_ROLE" },
    SECRET
  );

  const next = jest.fn();

  authenticate(
    makeReq({ authorization: `Bearer ${token}` }),
    res,
    next
  );

  expect(next).toHaveBeenCalledWith(
    expect.objectContaining({
      statusCode: 401,
      code: "UNAUTHORIZED",
    })
  );
});

  it("rejects a header that is not Bearer", () => {
    const next = jest.fn();
    authenticate(makeReq({ authorization: "Basic abc" }), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });

  it("rejects a malformed token", () => {
    const next = jest.fn();
    authenticate(makeReq({ authorization: "Bearer not.a.token" }), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });

  it("rejects a token signed with a different secret", () => {
    const token = jwt.sign({ sub: "u1", role: "USER" }, "other-secret");
    const next = jest.fn();
    authenticate(makeReq({ authorization: `Bearer ${token}` }), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });

  it("rejects an expired token", () => {
    const token = jwt.sign({ sub: "u1", role: "USER" }, SECRET, { expiresIn: -10 });
    const next = jest.fn();
    authenticate(makeReq({ authorization: `Bearer ${token}` }), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });

  it("sets req.user and calls next() with no error for a valid token", () => {
    const token = jwt.sign({ sub: "u1", role: "ADMIN" }, SECRET, { expiresIn: "1h" });
    const req = makeReq({ authorization: `Bearer ${token}` });
    const next = jest.fn();

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledWith();
    expect((req as unknown as { user: unknown }).user).toEqual({ id: "u1", role: "ADMIN" });
  });
});

describe("requireRole", () => {
  it("returns 401 when no user is attached", () => {
    const next = jest.fn();
    requireRole("ADMIN")(makeReq(), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 401, code: "UNAUTHORIZED" }));
  });

  it("returns 403 FORBIDDEN when the role does not match", () => {
    const next = jest.fn();
    requireRole("ADMIN")(makeReq({}, { id: "u1", role: "USER" }), res, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403, code: "FORBIDDEN" }));
  });

  it("allows a matching role", () => {
    const next = jest.fn();
    requireRole("ADMIN")(makeReq({}, { id: "a1", role: "ADMIN" }), res, next);
    expect(next).toHaveBeenCalledWith();
  });
});