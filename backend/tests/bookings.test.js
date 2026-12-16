import request from "supertest";
import { describe, it, expect } from "vitest";
import app from "../app.js";
import Booking from "../models/Booking.js";
import { auth, bookAndConfirm, bookSeats, createEvent, pastDate, signupUser } from "./helpers.js";

describe("bookings", () => {
  it("requires login", async () => {
    const event = await createEvent();
    const res = await request(app).post("/api/bookings").send({ eventId: String(event._id), seats: ["A1"] });
    expect(res.status).toBe(401);
  });

  it("validates seats", async () => {
    const user = await signupUser();
    const event = await createEvent();

    const invalid = await bookSeats(user.token, event._id, ["Z99"]);
    expect(invalid.status).toBe(400);

    const tooMany = await bookSeats(user.token, event._id, ["A1", "A2", "A3", "A4", "A5", "A6", "A7"]);
    expect(tooMany.status).toBe(400);

    const duplicate = await bookSeats(user.token, event._id, ["A1", "A1"]);
    expect(duplicate.status).toBe(400);

    const empty = await bookSeats(user.token, event._id, []);
    expect(empty.status).toBe(400);
  });

  it("creates a pending booking with the right total", async () => {
    const user = await signupUser();
    const event = await createEvent({ price: 150 });

    const res = await bookSeats(user.token, event._id, ["C5", "C6"]);
    expect(res.status).toBe(201);
    expect(res.body.status).toBe("pending");
    expect(res.body.totalPrice).toBe(300);
  });

  it("does not allow booking a past event", async () => {
    const user = await signupUser();
    const event = await createEvent({ date: pastDate(1) });

    const res = await bookSeats(user.token, event._id, ["A1"]);
    expect(res.status).toBe(400);
  });

  it("rejects a double booking and keeps the other seats free", async () => {
    const alice = await signupUser();
    const bob = await signupUser();
    const event = await createEvent();

    const first = await bookSeats(alice.token, event._id, ["C5"]);
    expect(first.status).toBe(201);

    const second = await bookSeats(bob.token, event._id, ["C5", "C6"]);
    expect(second.status).toBe(409);

    const seats = await request(app).get(`/api/bookings/event/${event._id}/seats`);
    expect(seats.body.bookedSeats).toEqual(["C5"]);
  });

  it("lets only one of two simultaneous requests get the same seat", async () => {
    const alice = await signupUser();
    const bob = await signupUser();
    const event = await createEvent();

    const [a, b] = await Promise.all([
      bookSeats(alice.token, event._id, ["E3"]),
      bookSeats(bob.token, event._id, ["E3"]),
    ]);

    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await Booking.countDocuments({ event: event._id })).toBe(1);
  });

  it("confirms a booking after a (demo) payment", async () => {
    const user = await signupUser();
    const event = await createEvent();
    const booking = await bookSeats(user.token, event._id, ["B2"]);
    const bookingId = booking.body._id;

    const order = await request(app).post("/api/payments/order").set(auth(user.token)).send({ bookingId });
    expect(order.status).toBe(200);
    expect(order.body.demo).toBe(true);

    const verify = await request(app).post("/api/payments/verify").set(auth(user.token)).send({ bookingId });
    expect(verify.status).toBe(200);
    expect(verify.body.status).toBe("confirmed");
  });

  it("does not let someone else pay for or read your booking", async () => {
    const alice = await signupUser();
    const bob = await signupUser();
    const event = await createEvent();
    const booking = await bookSeats(alice.token, event._id, ["B2"]);
    const bookingId = booking.body._id;

    const pay = await request(app).post("/api/payments/order").set(auth(bob.token)).send({ bookingId });
    expect(pay.status).toBe(404);

    const read = await request(app).get(`/api/bookings/${bookingId}`).set(auth(bob.token));
    expect(read.status).toBe(404);
  });

  it("returns only my own bookings", async () => {
    const alice = await signupUser();
    const bob = await signupUser();
    const event = await createEvent();
    await bookSeats(alice.token, event._id, ["A1"]);
    await bookSeats(bob.token, event._id, ["A2"]);

    const mine = await request(app).get("/api/bookings/my").set(auth(alice.token));
    expect(mine.status).toBe(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].seats).toEqual(["A1"]);
  });

  it("frees seats when a pending booking is cancelled", async () => {
    const user = await signupUser();
    const event = await createEvent();
    const booking = await bookSeats(user.token, event._id, ["D4"]);

    const del = await request(app).delete(`/api/bookings/${booking.body._id}`).set(auth(user.token));
    expect(del.status).toBe(200);

    const seats = await request(app).get(`/api/bookings/event/${event._id}/seats`);
    expect(seats.body.bookedSeats).toEqual([]);
  });

  it("cancels a confirmed booking, frees its seats and allows rebooking", async () => {
    const alice = await signupUser();
    const bob = await signupUser();
    const event = await createEvent();
    const { bookingId } = await bookAndConfirm(alice.token, event._id, ["F7", "F8"]);

    const cancel = await request(app).put(`/api/bookings/${bookingId}/cancel`).set(auth(alice.token));
    expect(cancel.status).toBe(200);
    expect(cancel.body.status).toBe("cancelled");

    const seats = await request(app).get(`/api/bookings/event/${event._id}/seats`);
    expect(seats.body.bookedSeats).toEqual([]);

    const rebook = await bookSeats(bob.token, event._id, ["F7", "F8"]);
    expect(rebook.status).toBe(201);
  });

  it("does not let someone cancel another user's booking, or a pending one", async () => {
    const alice = await signupUser();
    const bob = await signupUser();
    const event = await createEvent();
    const { bookingId } = await bookAndConfirm(alice.token, event._id, ["G1"]);

    const other = await request(app).put(`/api/bookings/${bookingId}/cancel`).set(auth(bob.token));
    expect(other.status).toBe(404);

    const pending = await bookSeats(alice.token, event._id, ["G2"]);
    const cancelPending = await request(app)
      .put(`/api/bookings/${pending.body._id}/cancel`)
      .set(auth(alice.token));
    expect(cancelPending.status).toBe(400);
  });
});
