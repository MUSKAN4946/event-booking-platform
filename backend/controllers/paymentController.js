import crypto from "crypto";
import Razorpay from "razorpay";
import Booking from "../models/Booking.js";
import Event from "../models/Event.js";
import { sendTicketEmail } from "../utils/emails.js";

const emailTicket = async (user, booking) => {
  try {
    console.log("Preparing ticket email");
    const event = await Event.findById(booking.event);
    if (event) await sendTicketEmail({ user, booking, event });
  } catch (error) {
    console.error("Ticket email failed:", error.message);
  }
};

export const createOrder = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findOne({ _id: bookingId, user: req.user._id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status !== "pending") {
      return res.status(400).json({ message: "This booking is not awaiting payment" });
    }

    if (process.env.PAYMENT_MODE === "demo") {
      return res.json({ demo: true, amount: booking.totalPrice * 100 });
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const order = await razorpay.orders.create({
      amount: booking.totalPrice * 100,
      currency: "INR",
      receipt: String(booking._id),
    });

    booking.orderId = order.id;
    await booking.save();

    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Booking not found" });
    }
    console.error("Create order failed:", error);
    res.status(500).json({ message: "Could not create payment order" });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { bookingId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const booking = await Booking.findOne({ _id: bookingId, user: req.user._id });
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }
    if (booking.status === "confirmed") {
      return res.json(booking);
    }

    if (process.env.PAYMENT_MODE === "demo") {
      booking.status = "confirmed";
      booking.paymentId = `demo_${Date.now()}`;
      await booking.save();
      emailTicket(req.user, booking);
      return res.json(booking);
    }

    if (booking.orderId !== razorpay_order_id) {
      return res.status(400).json({ message: "Order mismatch" });
    }

    const expected = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const a = Buffer.from(expected);
    const b = Buffer.from(String(razorpay_signature || ""));
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return res.status(400).json({ message: "Payment verification failed" });
    }

    booking.status = "confirmed";
    booking.paymentId = razorpay_payment_id;
    await booking.save();
    emailTicket(req.user, booking);

    res.json(booking);
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ message: "Booking not found" });
    }
    res.status(500).json({ message: error.message });
  }
};
