import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../app.js";
import { auth, bookAndConfirm, createAdmin, createEvent, signupUser } from "./helpers.js";

const review = (token, eventId, body) =>
  request(app).post(`/api/reviews/event/${eventId}`).set(auth(token)).send(body);

describe("reviews", () => {
  it("requires login", async () => {
    const event = await createEvent();
    const res = await request(app).post(`/api/reviews/event/${event._id}`).send({ rating: 5 });
    expect(res.status).toBe(401);
  });

  it("only lets people with a confirmed booking review", async () => {
    const user = await signupUser();
    const event = await createEvent();

    const noBooking = await review(user.token, event._id, { rating: 5, comment: "Nice" });
    expect(noBooking.status).toBe(403);

    await bookAndConfirm(user.token, event._id, ["A1"]);
    const ok = await review(user.token, event._id, { rating: 5, comment: "Nice" });
    expect(ok.status).toBe(201);
  });

  it("keeps one review per user and updates it", async () => {
    const user = await signupUser();
    const event = await createEvent();
    await bookAndConfirm(user.token, event._id, ["A1"]);

    await review(user.token, event._id, { rating: 3, comment: "Okay" });
    await review(user.token, event._id, { rating: 5, comment: "Great after all" });

    const list = await request(app).get(`/api/reviews/event/${event._id}`);
    expect(list.status).toBe(200);
    expect(list.body.count).toBe(1);
    expect(list.body.average).toBe(5);
    expect(list.body.reviews[0].comment).toBe("Great after all");
    expect(list.body.reviews[0].user.name).toBe("Test User");
  });

  it("validates the rating and comment", async () => {
    const user = await signupUser();
    const event = await createEvent();
    await bookAndConfirm(user.token, event._id, ["A1"]);

    expect((await review(user.token, event._id, { rating: 0 })).status).toBe(400);
    expect((await review(user.token, event._id, { rating: 6 })).status).toBe(400);
    expect((await review(user.token, event._id, { rating: 4.5 })).status).toBe(400);
    expect((await review(user.token, event._id, { rating: 4, comment: "x".repeat(501) })).status).toBe(400);
  });

  it("calculates the average rating across users", async () => {
    const alice = await signupUser({ name: "Alice" });
    const bob = await signupUser({ name: "Bob" });
    const event = await createEvent();
    await bookAndConfirm(alice.token, event._id, ["A1"]);
    await bookAndConfirm(bob.token, event._id, ["A2"]);

    await review(alice.token, event._id, { rating: 5 });
    await review(bob.token, event._id, { rating: 4 });

    const list = await request(app).get(`/api/reviews/event/${event._id}`);
    expect(list.body.count).toBe(2);
    expect(list.body.average).toBe(4.5);

    const events = await request(app).get("/api/events");
    expect(events.body.events[0].rating).toEqual({ average: 4.5, count: 2 });
  });

  it("lets the owner or an admin delete a review, but nobody else", async () => {
    const alice = await signupUser({ name: "Alice" });
    const bob = await signupUser({ name: "Bob" });
    const admin = await createAdmin();
    const event = await createEvent();
    await bookAndConfirm(alice.token, event._id, ["A1"]);

    const created = await review(alice.token, event._id, { rating: 4 });
    const id = created.body._id;

    const stranger = await request(app).delete(`/api/reviews/${id}`).set(auth(bob.token));
    expect(stranger.status).toBe(403);

    const byAdmin = await request(app).delete(`/api/reviews/${id}`).set(auth(admin.token));
    expect(byAdmin.status).toBe(200);

    await review(alice.token, event._id, { rating: 2 });
    const again = await request(app).get(`/api/reviews/event/${event._id}`);
    const mine = await request(app).delete(`/api/reviews/${again.body.reviews[0]._id}`).set(auth(alice.token));
    expect(mine.status).toBe(200);
  });
});
