import express from "express";
import {
  createBooking,
  getMyBookings,
  getBookedSeats,
  getBookingById,
  cancelPendingBooking,
  cancelBooking,
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get("/event/:eventId/seats", getBookedSeats);
router.put("/:id/cancel", protect, cancelBooking);
router.get("/:id", protect, getBookingById);
router.delete("/:id", protect, cancelPendingBooking);

export default router;