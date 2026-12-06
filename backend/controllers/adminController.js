import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import User from "../models/User.js";

export const getStats = async (req, res) => {
  try {
    const [totalEvents, totalUsers, perEvent] = await Promise.all([
      Event.countDocuments(),
      User.countDocuments(),
      Booking.aggregate([
        { $match: { status: "confirmed" } },
        {
          $group: {
            _id: "$event",
            bookings: { $sum: 1 },
            seats: { $sum: { $size: "$seats" } },
            revenue: { $sum: "$totalPrice" },
          },
        },
        { $lookup: { from: "events", localField: "_id", foreignField: "_id", as: "event" } },
        { $unwind: "$event" },
        {
          $project: {
            _id: 0,
            eventId: "$_id",
            title: "$event.title",
            bookings: 1,
            seats: 1,
            revenue: 1,
          },
        },
        { $sort: { revenue: -1 } },
      ]),
    ]);

    const totals = perEvent.reduce(
      (acc, e) => ({
        bookings: acc.bookings + e.bookings,
        seats: acc.seats + e.seats,
        revenue: acc.revenue + e.revenue,
      }),
      { bookings: 0, seats: 0, revenue: 0 }
    );

    res.json({
      totalEvents,
      totalUsers,
      totalBookings: totals.bookings,
      totalSeats: totals.seats,
      totalRevenue: totals.revenue,
      perEvent,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "name email")
      .populate("event", "title date")
      .sort({ createdAt: -1 })
      .limit(100);
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};