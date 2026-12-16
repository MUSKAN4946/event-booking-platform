import express from "express";
import { getReviews, saveReview, deleteReview } from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/event/:eventId", getReviews);
router.post("/event/:eventId", protect, saveReview);
router.delete("/:id", protect, deleteReview);

export default router;
