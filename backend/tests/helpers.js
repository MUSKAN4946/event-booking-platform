import request from "supertest";
import app from "../app.js";
import User from "../models/User.js";
import Event from "../models/Event.js";

let counter = 0;

export const auth = (token) => ({ Authorization: `Bearer ${token}` });

export const signupUser = async (overrides = {}) => {
  counter += 1;
  const body = {
    name: "Test User",
    email: `user${counter}@example.com`,
    password: "password123",
    ...overrides,
  };
  const res = await request(app).post("/api/auth/signup").send(body);
  return { ...res.body, email: body.email, password: body.password };
};

export const createAdmin = async () => {
  const admin = await signupUser({ name: "Admin User" });
  await User.updateOne({ _id: admin._id }, { role: "admin" });
  return admin;
};

export const futureDate = (days = 7) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
export const pastDate = (days = 7) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

export const createEvent = (overrides = {}) =>
  Event.create({
    title: "Test Event",
    description: "A test event",
    category: "Music",
    venue: "Test Hall",
    city: "Indore",
    date: futureDate(),
    price: 100,
    totalSeats: 96,
    ...overrides,
  });

export const bookSeats = (token, eventId, seats) =>
  request(app).post("/api/bookings").set(auth(token)).send({ eventId: String(eventId), seats });

export const bookAndConfirm = async (token, eventId, seats) => {
  const booking = await bookSeats(token, eventId, seats);
  const bookingId = booking.body._id;
  await request(app).post("/api/payments/order").set(auth(token)).send({ bookingId });
  const verify = await request(app).post("/api/payments/verify").set(auth(token)).send({ bookingId });
  return { bookingId, booking, verify };
};
