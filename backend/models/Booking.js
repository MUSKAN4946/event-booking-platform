import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: "Event", required: true },
    seats: { type: [String], required: true },
    totalPrice: { type: Number, required: true },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled"],
      default: "pending",
    },
    active: { type: Boolean, default: true },
    orderId: { type: String },
    paymentId: { type: String },
  },
  { timestamps: true, autoIndex: false }
);

bookingSchema.index(
  { event: 1, seats: 1 },
  { unique: true, partialFilterExpression: { active: true } }
);

export default mongoose.model("Booking", bookingSchema);