import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { formatDate } from "../components/EventCard";

const statusStyle = {
  confirmed: "bg-green-500/15 text-green-400",
  cancelled: "bg-red-500/15 text-red-400",
  pending: "bg-accent/15 text-accent",
};

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancelling, setCancelling] = useState(null);

  useEffect(() => {
    let ignore = false;
    api
      .get("/bookings/my")
      .then(({ data }) => {
        if (!ignore) setBookings(data);
      })
      .catch(() => {
        if (!ignore) setError("Could not load your bookings. Please try again.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleCancel = async (b) => {
    const ok = window.confirm(
      `Cancel your booking for "${b.event.title}"? Seats ${b.seats.join(", ")} will be released. Refunds are not processed in this demo.`
    );
    if (!ok) return;
    setCancelling(b._id);
    setError("");
    try {
      const { data } = await api.put(`/bookings/${b._id}/cancel`);
      setBookings((prev) => prev.map((x) => (x._id === b._id ? { ...x, status: data.status } : x)));
    } catch (err) {
      setError(err.response?.data?.message || "Could not cancel the booking.");
    } finally {
      setCancelling(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">My bookings</h1>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-8 flex flex-col gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
      ) : bookings.length === 0 && !error ? (
        <div className="mt-8 rounded-2xl bg-surface p-10 text-center">
          <h2 className="font-heading text-xl font-semibold">No bookings yet</h2>
          <p className="mt-2 text-muted">Find an event you like and book your seats.</p>
          <Link to="/" className="mt-6 inline-flex min-h-11 items-center rounded-lg bg-primary px-6 font-medium hover:bg-primary/90">
            Browse events
          </Link>
        </div>
      ) : (
        <div className="mt-8 flex flex-col gap-4">
          {bookings.map((b) => {
            const canCancel = b.status === "confirmed" && b.event && new Date(b.event.date) > new Date();
            return (
              <div key={b._id} className="flex flex-col gap-4 rounded-2xl bg-surface p-6 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-heading text-xl font-semibold">{b.event?.title ?? "Event removed"}</h2>
                  {b.event && (
                    <p className="mt-1 text-muted">
                      {formatDate(b.event.date)} · {b.event.venue}, {b.event.city}
                    </p>
                  )}
                  <p className="mt-2">
                    Seats: <span className="font-medium">{b.seats.join(", ")}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-4 sm:flex-col sm:items-end">
                  <span className={`rounded-full px-3 py-1 text-sm capitalize ${statusStyle[b.status] || ""}`}>
                    {b.status}
                  </span>
                  <span className="text-xl font-medium">₹{b.totalPrice}</span>
                  {b.status === "confirmed" && (
                    <Link to={`/bookings/${b._id}/ticket`} className="text-accent hover:underline">
                      View ticket
                    </Link>
                  )}
                  {canCancel && (
                    <button
                      onClick={() => handleCancel(b)}
                      disabled={cancelling === b._id}
                      className="min-h-11 rounded-lg border border-red-500/50 px-4 text-red-400 hover:bg-red-500/10 disabled:opacity-60"
                    >
                      {cancelling === b._id ? "Cancelling..." : "Cancel booking"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}