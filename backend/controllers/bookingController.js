import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import { onSeatsBooked, onSeatsReleased } from "../sockets/seatLocks.js";

const SEAT_PATTERN = /^[A-H]([1-9]|1[0-2])$/;

export const createBooking = async (req, res) => {
  try {
    const { eventId, seats } = req.body;

    if (!eventId || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ message: "eventId and seats are required" });
    }
    if (seats.length > 6) {
      return res.status(400).json({ message: "You can book at most 6 seats" });
    }
    const uniqueSeats = [...new Set(seats)];
    if (uniqueSeats.length !== seats.length || !uniqueSeats.every((s) => SEAT_PATTERN.test(s))) {
      return res.status(400).json({ message: "Invalid seats" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }


    
    if (new Date(event.date) <= new Date()) {
      return res.status(400).json({ message: "This event has already started" });
    }




      const booking = await Booking.create({
      user: req.user._id,
      event: event._id,
      seats: uniqueSeats,
      totalPrice: event.price * uniqueSeats.length,
    });

    const io = req.app.get("io");
    if (io) onSeatsBooked(io, String(event._id), uniqueSeats);

    res.status(201).json(booking);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "One or more seats are already booked" });
    }
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

export const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("event", "title date venue city")
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getBookedSeats = async (req, res) => {
  try {
    const bookings = await Booking.find({ event: req.params.eventId, status: { $ne: "cancelled" } });
    const bookedSeats = bookings.flatMap((b) => b.seats);
    res.json({ bookedSeats });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Event not found" });
    }
    res.status(500).json({ message: error.message });
  }
};






export const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id }).populate(
      "event",
      "title date venue city"
    );
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.json(booking);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.status(500).json({ message: error.message });
  }
};

export const cancelPendingBooking = async (req, res) => {
  try {
    const booking = await Booking.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
      status: "pending",
    });
    if (!booking) {
      return res.status(404).json({ message: "Pending booking not found" });
    }
    const io = req.app.get("io");
    if (io) onSeatsReleased(io, String(booking.event), booking.seats);
    res.json({ message: "Booking cancelled" });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Pending booking not found" });
    }
    res.status(500).json({ message: error.message });
  }
};




export const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({ _id: req.params.id, user: req.user._id }).populate(
      "event",
      "date"
    );
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "confirmed") {
      return res.status(400).json({ message: "Only confirmed bookings can be cancelled" });
    }
    if (!booking.event || new Date(booking.event.date) <= new Date()) {
      return res.status(400).json({ message: "This event has already started" });
    }

    booking.status = "cancelled";
    booking.active = false;
    await booking.save();

    const io = req.app.get("io");
    if (io) onSeatsReleased(io, String(booking.event._id), booking.seats);

    res.json(booking);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.status(500).json({ message: error.message });
  }
};