import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import api from "../api/axios";
import { formatDate } from "../components/EventCard";

export default function Ticket() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    api
      .get(`/bookings/${id}`)
      .then(({ data }) => {
        if (!ignore) setBooking(data);
      })
      .catch(() => {
        if (!ignore) setError("Ticket not found.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  if (loading) {
    return <div className="mx-auto h-80 max-w-3xl animate-pulse px-4 py-12" />;
  }

  if (error || !booking || booking.status !== "confirmed") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p role="alert" className="text-red-400">{error || "This ticket is not available yet."}</p>
        <Link to="/bookings" className="mt-6 inline-block text-accent hover:underline">
          Back to my bookings
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <p className="mb-4 font-medium text-green-400">Booking confirmed</p>

      <div className="flex flex-col overflow-hidden rounded-2xl bg-surface sm:flex-row">
        <div className="flex flex-1 flex-col gap-4 p-8">
          <h1 className="font-heading text-3xl font-bold">{booking.event?.title}</h1>
          {booking.event && (
            <p className="text-muted">
              {formatDate(booking.event.date)}
              <br />
              {booking.event.venue}, {booking.event.city}
            </p>
          )}
          <div className="mt-2 flex gap-10">
            <div>
              <p className="text-sm text-muted">Seats</p>
              <p className="text-lg font-medium">{booking.seats.join(", ")}</p>
            </div>
            <div>
              <p className="text-sm text-muted">Booking ID</p>
              <p className="text-lg font-medium">EH-{booking._id.slice(-8).toUpperCase()}</p>
            </div>
          </div>
          <p className="text-sm text-muted">Paid ₹{booking.totalPrice}</p>
        </div>

        <div className="flex flex-col items-center justify-center gap-3 bg-white p-8">
          <QRCodeSVG value={`EVENTHUB:${booking._id}`} size={180} />
          <p className="font-medium text-slate-900">Scan at entry</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4 print:hidden">
        <button
          onClick={() => window.print()}
          className="min-h-11 rounded-lg bg-primary px-6 font-medium hover:bg-primary/90"
        >
          Print / Save as PDF
        </button>
        <Link to="/bookings" className="flex min-h-11 items-center rounded-lg border border-slate-600 px-6 hover:bg-surface">
          My bookings
        </Link>
      </div>
    </div>
  );
}