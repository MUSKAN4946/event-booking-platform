import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../app.js";
import { auth, createAdmin, createEvent, futureDate, pastDate, signupUser } from "./helpers.js";

const payload = () => ({
  title: "Admin Event",
  description: "Created in a test",
  category: "Tech",
  venue: "Innovation Hub",
  city: "Bhopal",
  date: futureDate(10).toISOString(),
  price: 250,
  totalSeats: 96,
});

describe("events (public)", () => {
  it("lists only upcoming events unless includePast is set", async () => {
    await createEvent({ title: "Upcoming" });
    await createEvent({ title: "Old one", date: pastDate() });

    const normal = await request(app).get("/api/events");
    expect(normal.status).toBe(200);
    expect(normal.body.events.map((e) => e.title)).toEqual(["Upcoming"]);

    const all = await request(app).get("/api/events").query({ includePast: "true" });
    expect(all.body.events).toHaveLength(2);
  });

  it("supports search, category filter and pagination", async () => {
    await createEvent({ title: "Rock Night", category: "Music" });
    await createEvent({ title: "Comedy Show", category: "Comedy" });
    await createEvent({ title: "Tech Talk", category: "Tech" });

    const search = await request(app).get("/api/events").query({ search: "rock" });
    expect(search.body.events).toHaveLength(1);

    const category = await request(app).get("/api/events").query({ category: "Tech" });
    expect(category.body.events.map((e) => e.title)).toEqual(["Tech Talk"]);

    const page = await request(app).get("/api/events").query({ limit: 2, page: 1 });
    expect(page.body.events).toHaveLength(2);
    expect(page.body.pages).toBe(2);
    expect(page.body.total).toBe(3);
  });

  it("treats special characters in search as plain text", async () => {
    await createEvent({ title: "Normal Event" });
    const res = await request(app).get("/api/events").query({ search: "(" });
    expect(res.status).toBe(200);
    expect(res.body.events).toHaveLength(0);
  });

  it("returns 404 for an unknown or invalid event id", async () => {
    const invalid = await request(app).get("/api/events/not-an-id");
    expect(invalid.status).toBe(404);
  });
});

describe("events (admin)", () => {
  it("blocks anonymous and normal users from creating events", async () => {
    const anon = await request(app).post("/api/events").send(payload());
    expect(anon.status).toBe(401);

    const user = await signupUser();
    const normal = await request(app).post("/api/events").set(auth(user.token)).send(payload());
    expect(normal.status).toBe(403);
  });

  it("lets an admin create, update and delete an event", async () => {
    const admin = await createAdmin();

    const created = await request(app).post("/api/events").set(auth(admin.token)).send(payload());
    expect(created.status).toBe(201);
    expect(created.body.createdBy).toBe(admin._id);
    const id = created.body._id;

    const updated = await request(app)
      .put(`/api/events/${id}`)
      .set(auth(admin.token))
      .send({ price: 500, createdBy: "507f1f77bcf86cd799439011" });
    expect(updated.status).toBe(200);
    expect(updated.body.price).toBe(500);
    expect(updated.body.createdBy).toBe(admin._id);

    const removed = await request(app).delete(`/api/events/${id}`).set(auth(admin.token));
    expect(removed.status).toBe(200);

    const gone = await request(app).get(`/api/events/${id}`);
    expect(gone.status).toBe(404);
  });

  it("rejects invalid event data", async () => {
    const admin = await createAdmin();
    const res = await request(app)
      .post("/api/events")
      .set(auth(admin.token))
      .send({ ...payload(), price: -5 });
    expect(res.status).toBe(400);
  });
});
