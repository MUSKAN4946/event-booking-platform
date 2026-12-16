import crypto from "crypto";
import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../app.js";
import User from "../models/User.js";
import { auth, signupUser } from "./helpers.js";

describe("auth", () => {
  it("signs up a user, hashes the password and never returns it", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Muskan", email: "m@example.com", password: "password123" });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.password).toBeUndefined();

    const saved = await User.findOne({ email: "m@example.com" });
    expect(saved.password).not.toBe("password123");
    expect(saved.role).toBe("user");
  });

  it("ignores a role sent in the signup body", async () => {
    const res = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Sneaky", email: "s@example.com", password: "password123", role: "admin" });

    expect(res.status).toBe(201);
    expect(res.body.role).toBe("user");
  });

  it("rejects a duplicate email and missing fields", async () => {
    const user = await signupUser();
    const dup = await request(app)
      .post("/api/auth/signup")
      .send({ name: "Again", email: user.email, password: "password123" });
    expect(dup.status).toBe(400);

    const missing = await request(app).post("/api/auth/signup").send({ email: "x@example.com" });
    expect(missing.status).toBe(400);
  });

  it("logs in with the right password and rejects a wrong one", async () => {
    const user = await signupUser();

    const ok = await request(app).post("/api/auth/login").send({ email: user.email, password: user.password });
    expect(ok.status).toBe(200);
    expect(ok.body.token).toBeTruthy();

    const bad = await request(app).post("/api/auth/login").send({ email: user.email, password: "wrong-password" });
    expect(bad.status).toBe(401);
  });

  it("protects /me and hides sensitive fields", async () => {
    const user = await signupUser();

    const noToken = await request(app).get("/api/auth/me");
    expect(noToken.status).toBe(401);

    const res = await request(app).get("/api/auth/me").set(auth(user.token));
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(user.email);
    expect(res.body.password).toBeUndefined();
    expect(res.body.resetPasswordToken).toBeUndefined();
  });

  it("changes the password only with the correct current password", async () => {
    const user = await signupUser();

    const wrong = await request(app)
      .put("/api/auth/password")
      .set(auth(user.token))
      .send({ currentPassword: "nope-nope", newPassword: "newpassword123" });
    expect(wrong.status).toBe(401);

    const short = await request(app)
      .put("/api/auth/password")
      .set(auth(user.token))
      .send({ currentPassword: user.password, newPassword: "short" });
    expect(short.status).toBe(400);

    const ok = await request(app)
      .put("/api/auth/password")
      .set(auth(user.token))
      .send({ currentPassword: user.password, newPassword: "newpassword123" });
    expect(ok.status).toBe(200);

    const oldLogin = await request(app).post("/api/auth/login").send({ email: user.email, password: user.password });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post("/api/auth/login").send({ email: user.email, password: "newpassword123" });
    expect(newLogin.status).toBe(200);
  });

  it("gives the same forgot-password answer for known and unknown emails", async () => {
    const user = await signupUser();

    const known = await request(app).post("/api/auth/forgot-password").send({ email: user.email });
    const unknown = await request(app).post("/api/auth/forgot-password").send({ email: "nobody@example.com" });

    expect(known.status).toBe(200);
    expect(unknown.status).toBe(200);
    expect(known.body.message).toBe(unknown.body.message);
  });

  it("resets the password with a valid token only once", async () => {
    const user = await signupUser();
    const raw = "a".repeat(64);
    await User.updateOne(
      { _id: user._id },
      {
        resetPasswordToken: crypto.createHash("sha256").update(raw).digest("hex"),
        resetPasswordExpires: new Date(Date.now() + 60 * 1000),
      }
    );

    const first = await request(app).post(`/api/auth/reset-password/${raw}`).send({ password: "brandnew123" });
    expect(first.status).toBe(200);

    const login = await request(app).post("/api/auth/login").send({ email: user.email, password: "brandnew123" });
    expect(login.status).toBe(200);

    const second = await request(app).post(`/api/auth/reset-password/${raw}`).send({ password: "another12345" });
    expect(second.status).toBe(400);
  });

  it("rejects an expired reset token", async () => {
    const user = await signupUser();
    const raw = "b".repeat(64);
    await User.updateOne(
      { _id: user._id },
      {
        resetPasswordToken: crypto.createHash("sha256").update(raw).digest("hex"),
        resetPasswordExpires: new Date(Date.now() - 60 * 1000),
      }
    );

    const res = await request(app).post(`/api/auth/reset-password/${raw}`).send({ password: "brandnew123" });
    expect(res.status).toBe(400);
  });
});
