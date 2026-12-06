import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";

const LOCK_MS = 5 * 60 * 1000;
const MAX_SEATS = 6;
const SEAT_PATTERN = /^[A-H]([1-9]|1[0-2])$/;

// eventId -> Map(seat -> { socketId, expiresAt })
const locks = new Map();

const room = (eventId) => `event:${eventId}`;

const snapshot = (eventId) => {
  const eventLocks = locks.get(eventId);
  if (!eventLocks) return [];
  return [...eventLocks.entries()].map(([seat, l]) => ({
    seat,
    by: l.socketId,
    expiresAt: l.expiresAt,
  }));
};

const broadcast = (io, eventId) => {
  io.to(room(eventId)).emit("locks_update", snapshot(eventId));
};

export const onSeatsBooked = (io, eventId, seats) => {
  const eventLocks = locks.get(eventId);
  if (eventLocks) seats.forEach((s) => eventLocks.delete(s));
  io.to(room(eventId)).emit("seats_booked", seats);
  broadcast(io, eventId);
};

export const initSockets = (io) => {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Not authorized"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.userId = decoded.id;
      next();
    } catch {
      next(new Error("Not authorized"));
    }
  });

  io.on("connection", (socket) => {
    socket.on("join_event", (eventId) => {
      if (!mongoose.isValidObjectId(eventId)) return;
      socket.join(room(eventId));
      socket.emit("locks_update", snapshot(eventId));
    });

    socket.on("lock_seat", async ({ eventId, seat } = {}, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};

      if (!mongoose.isValidObjectId(eventId) || !SEAT_PATTERN.test(seat)) {
        return reply({ ok: false, message: "Invalid seat" });
      }

      const alreadyBooked = await Booking.exists({
        event: eventId,
        seats: seat,
        status: { $ne: "cancelled" },
      });
      if (alreadyBooked) {
        return reply({ ok: false, message: "This seat is already booked" });
      }

      if (!locks.has(eventId)) locks.set(eventId, new Map());
      const eventLocks = locks.get(eventId);
      const existing = eventLocks.get(seat);

      if (existing && existing.socketId !== socket.id && existing.expiresAt > Date.now()) {
        return reply({ ok: false, message: "Someone else is holding this seat" });
      }

      const mine = [...eventLocks.values()].filter((l) => l.socketId === socket.id).length;
      if (existing?.socketId !== socket.id && mine >= MAX_SEATS) {
        return reply({ ok: false, message: `You can hold at most ${MAX_SEATS} seats` });
      }

      eventLocks.set(seat, { socketId: socket.id, expiresAt: Date.now() + LOCK_MS });
      broadcast(io, eventId);
      reply({ ok: true });
    });

    socket.on("unlock_seat", ({ eventId, seat } = {}) => {
      const eventLocks = locks.get(eventId);
      const existing = eventLocks?.get(seat);
      if (existing && existing.socketId === socket.id) {
        eventLocks.delete(seat);
        broadcast(io, eventId);
      }
    });

    socket.on("disconnect", () => {
      for (const [eventId, eventLocks] of locks) {
        let changed = false;
        for (const [seat, l] of eventLocks) {
          if (l.socketId === socket.id) {
            eventLocks.delete(seat);
            changed = true;
          }
        }
        if (changed) broadcast(io, eventId);
      }
    });
  });

  // Har 10 second me expire hue locks hata do
  setInterval(() => {
    const now = Date.now();
    for (const [eventId, eventLocks] of locks) {
      let changed = false;
      for (const [seat, l] of eventLocks) {
        if (l.expiresAt <= now) {
          eventLocks.delete(seat);
          changed = true;
        }
      }
      if (changed) broadcast(io, eventId);
    }
  }, 10000);
};





export const onSeatsReleased = (io, eventId, seats) => {
  io.to(room(eventId)).emit("seats_released", seats);
};

export const startPendingCleanup = (io) => {
  setInterval(async () => {
    try {
      const cutoff = new Date(Date.now() - 10 * 60 * 1000);
      const stale = await Booking.find({ status: "pending", createdAt: { $lt: cutoff } });
      for (const b of stale) {
        await Booking.deleteOne({ _id: b._id });
        onSeatsReleased(io, String(b.event), b.seats);
      }
    } catch (error) {
      console.error("Pending booking cleanup failed:", error.message);
    }
  }, 60 * 1000);
};