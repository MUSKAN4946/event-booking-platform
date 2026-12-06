import express from "express";
import { createBooking, getMyBookings, getBookedSeats } from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createBooking);
router.get("/my", protect, getMyBookings);
router.get("/event/:eventId/seats", getBookedSeats);

export default router;