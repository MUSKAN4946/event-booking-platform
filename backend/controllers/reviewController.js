import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import Review from "../models/Review.js";

export const getReviews = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(404).json({ message: "Event not found" });
    }

    const [reviews, stats] = await Promise.all([
      Review.find({ event: eventId }).populate("user", "name").sort({ createdAt: -1 }).limit(50),
      Review.aggregate([
        { $match: { event: new mongoose.Types.ObjectId(eventId) } },
        { $group: { _id: null, average: { $avg: "$rating" }, count: { $sum: 1 } } },
      ]),
    ]);

    res.json({
      reviews,
      average: stats[0] ? Math.round(stats[0].average * 10) / 10 : 0,
      count: stats[0] ? stats[0].count : 0,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const saveReview = async (req, res) => {
  try {
    const { eventId } = req.params;
    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(404).json({ message: "Event not found" });
    }

    const rating = Number(req.body.rating);
    const comment = String(req.body.comment || "").trim();

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }
    if (comment.length > 500) {
      return res.status(400).json({ message: "Comment must be 500 characters or less" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ message: "Event not found" });
    }

    const hasBooking = await Booking.exists({
      event: eventId,
      user: req.user._id,
      status: "confirmed",
    });
    if (!hasBooking) {
      return res.status(403).json({ message: "Only people who booked this event can review it" });
    }

    const review = await Review.findOneAndUpdate(
      { event: eventId, user: req.user._id },
      { rating, comment },
      { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
    );

    res.status(201).json(review);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Please try again" });
    }
    res.status(500).json({ message: error.message });
  }
};

export const deleteReview = async (req, res) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    const isOwner = String(review.user) === String(req.user._id);
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "You cannot delete this review" });
    }

    await review.deleteOne();
    res.json({ message: "Review deleted" });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Review not found" });
    }
    res.status(500).json({ message: error.message });
  }
};
