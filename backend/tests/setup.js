import { beforeAll, afterAll, afterEach, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import User from "../models/User.js";
import Event from "../models/Event.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";

// Test-only settings. Empty email keys mean no real email is ever sent from tests.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";
process.env.PAYMENT_MODE = "demo";
process.env.BREVO_API_KEY = "";
process.env.EMAIL_FROM = "";
process.env.CLIENT_URL = "http://localhost:5173";

vi.spyOn(console, "log").mockImplementation(() => {});
vi.spyOn(console, "warn").mockImplementation(() => {});

let mongod;

beforeAll(async () => {
  const external = process.env.TEST_MONGO_URI;
  if (external) {
    if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)/.test(external)) {
      throw new Error("TEST_MONGO_URI must point to a local MongoDB (localhost or 127.0.0.1)");
    }
    await mongoose.connect(external);
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
  await Promise.all([User, Event, Booking, Review].map((m) => m.syncIndexes()));
});

afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});
