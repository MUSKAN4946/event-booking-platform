import mongoose from "mongoose";
import Booking from "../models/Booking.js";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB error: ${error.message}`);
    process.exit(1);
  }

  try {
    await Booking.updateMany({ active: { $exists: false } }, { $set: { active: true } });
    await Booking.syncIndexes();
    console.log("Booking indexes synced");
  } catch (error) {
    console.error(`Index sync failed: ${error.message}`);
  }
};

export default connectDB;