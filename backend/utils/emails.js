import sendEmail from "./sendEmail.js";

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const clientUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

const wrap = (title, body) => `
<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#0F172A">
  <h2 style="margin:0 0 16px">${title}</h2>
  ${body}
  <p style="margin-top:32px;color:#64748B;font-size:13px">EventHub is a portfolio demo project. No real payment was made.</p>
</div>`;

export const sendTicketEmail = ({ user, booking, event }) => {
  const when = new Date(event.date).toLocaleString("en-IN", {
    dateStyle: "full",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
  const link = `${clientUrl()}/bookings/${booking._id}/ticket`;

  return sendEmail({
    to: user.email,
    subject: `Your tickets for ${event.title}`,
    html: wrap(
      "Booking confirmed",
      `<p>Hi ${esc(user.name)}, your booking is confirmed.</p>
       <p><strong>${esc(event.title)}</strong><br>${esc(when)}<br>${esc(event.venue)}, ${esc(event.city)}</p>
       <p>Seats: <strong>${esc(booking.seats.join(", "))}</strong><br>Total: <strong>₹${esc(booking.totalPrice)}</strong></p>
       <p><a href="${link}" style="display:inline-block;background:#7C3AED;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none">View your ticket and QR code</a></p>`
    ),
  });
};

export const sendResetEmail = ({ user, token }) => {
  const link = `${clientUrl()}/reset-password/${token}`;

  return sendEmail({
    to: user.email,
    subject: "Reset your EventHub password",
    html: wrap(
      "Reset your password",
      `<p>Hi ${esc(user.name)}, we received a request to reset your password.</p>
       <p><a href="${link}" style="display:inline-block;background:#7C3AED;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none">Choose a new password</a></p>
       <p>This link works for 30 minutes. If you did not ask for it, you can ignore this email.</p>`
    ),
  });
};
