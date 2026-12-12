import { clearSession, getToken, getUser, saveSession } from "./session";

const user = { id: "u1", name: "Asha Rao", email: "asha@example.com", role: "USER" as const };

describe("session storage", () => {
  it("returns null when nothing is stored", () => {
    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  it("saves and reads the token and user", () => {
    saveSession("tok", user);
    expect(getToken()).toBe("tok");
    expect(getUser()).toEqual(user);
    expect(localStorage.getItem("ticketnest_token")).toBe("tok");
  });

  it("clears everything", () => {
    saveSession("tok", user);
    clearSession();
    expect(getToken()).toBeNull();
    expect(getUser()).toBeNull();
  });

  it("treats corrupted stored user JSON as logged out instead of crashing", () => {
    localStorage.setItem("ticketnest_user", "{not json");
    expect(getUser()).toBeNull();
  });
});