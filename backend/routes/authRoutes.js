import express from "express";
import { signup, login, getMe, changePassword } from "../controllers/authController.js";
import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", protect, getMe);
router.put("/password", protect, changePassword);

router.get("/admin-check", protect, adminOnly, (req, res) => {
  res.json({ message: `Welcome admin ${req.user.name}` });
});

export default router;