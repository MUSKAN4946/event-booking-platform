import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { createSocket } from "../api/socket";
import { useAuth } from "../context/AuthContext";

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const COLS = Array.from({ length: 12 }, (_, i) => i + 1);
const MAX_SEATS = 6;

const formatTime = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = String(Math.floor(total / 60)).padStart(2, "0");
  const s = String(total % 60).padStart(2, "0");
  return `${m}:${s}`;
};

export default function SeatSelection() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const socketRef = useRef(null);

  const [event, setEvent] = useState(null);
  const [booked, setBooked] = useState([]);
  const [locks, setLocks] = useState([]);
  const [socketId, setSocketId] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(null);

  useEffect(() => {
    let ignore = false;
    Promise.all([api.get(`/events/${id}`), api.get(`/bookings/event/${id}/seats`)])
      .then(([eventRes, seatsRes]) => {
        if (ignore) return;
        setEvent(eventRes.data);
        setBooked(seatsRes.data.bookedSeats);
      })
      .catch(() => {
        if (!ignore) setError("Could not load this event. Please try again.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  useEffect(() => {
    const socket = createSocket(user.token);
    socketRef.current = socket;

    socket.on("connect", () => {
      setSocketId(socket.id);
      socket.emit("join_event", id);
    });
    socket.on("locks_update", setLocks);
    socket.on("seats_booked", (seats) =>
      setBooked((prev) => [...new Set([...prev, ...seats])])
    );
    socket.on("connect_error", () =>
      setError("Live seat updates are unavailable. Please refresh the page.")
    );
        socket.on("seats_released", (seats) =>
      setBooked((prev) => prev.filter((s) => !seats.includes(s)))
    );

    return () => {
      socket.disconnect();
    };
  }, [id, user.token]);

  const myLocks = locks.filter((l) => l.by === socketId);
  const selected = myLocks.map((l) => l.seat);
  const lockedByOthers = locks.filter((l) => l.by !== socketId).map((l) => l.seat);
  const earliestExpiry = myLocks.length ? Math.min(...myLocks.map((l) => l.expiresAt)) : null;

  useEffect(() => {
    if (!myLocks.length) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [myLocks.length]);

  useEffect(() => {
    if (earliestExpiry && now >= earliestExpiry) {
      setError("Your seat hold expired. Please choose your seats again.");
    }
  }, [now, earliestExpiry]);

  const toggleSeat = (seat) => {
    setError("");
    const socket = socketRef.current;
    if (!socket) return;

    if (selected.includes(seat)) {
      socket.emit("unlock_seat", { eventId: id, seat });
      return;
    }
    if (selected.length >= MAX_SEATS) {
      setError(`You can select at most ${MAX_SEATS} seats.`);
      return;
    }
    socket.emit("lock_seat", { eventId: id, seat }, (res) => {
      if (!res?.ok) setError(res?.message || "Could not hold this seat");
    });
  };

    const handleConfirm = async () => {
    setSubmitting(true);
    setError("");
    let bookingId = null;
    try {
      const { data: booking } = await api.post("/bookings", { eventId: id, seats: selected });
      bookingId = booking._id;
      const { data: order } = await api.post("/payments/order", { bookingId });

      
      if (order.demo) {
        setDemo({ bookingId, amount: order.amount / 100 });
        return;
      }

      if (!window.Razorpay) throw new Error("Payment window could not load. Please refresh.");

      let paid = false;
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        order_id: order.orderId,
        name: "EventHub",
        description: event.title,
        prefill: { name: user.name, email: user.email },
        theme: { color: "#7C3AED" },
        handler: async (response) => {
          paid = true;
          try {
            await api.post("/payments/verify", { bookingId, ...response });
            navigate(`/bookings/${bookingId}/ticket`);
          } catch {
            setError("Payment could not be verified. Please check My bookings.");
            setSubmitting(false);
          }
        },
        modal: {
          ondismiss: async () => {
            if (!paid) {
              await api.delete(`/bookings/${bookingId}`).catch(() => {});
              setSubmitting(false);
            }
          },
        },
      });
      rzp.open();
    } catch (err) {
      if (bookingId) await api.delete(`/bookings/${bookingId}`).catch(() => {});
      if (err.response?.status === 409) {
        const { data } = await api.get(`/bookings/event/${id}/seats`);
        setBooked(data.bookedSeats);
        selected
          .filter((s) => data.bookedSeats.includes(s))
          .forEach((s) => socketRef.current?.emit("unlock_seat", { eventId: id, seat: s }));
        setError("Some seats were just booked by someone else. Please choose again.");
      } else {
        setError(err.response?.data?.message || err.message || "Booking failed. Please try again.");
      }
      setSubmitting(false);
    }
  };



  const payDemo = async () => {
    try {
      await api.post("/payments/verify", { bookingId: demo.bookingId });
      navigate(`/bookings/${demo.bookingId}/ticket`);
    } catch {
      setError("Demo payment failed. Please try again.");
      setDemo(null);
      setSubmitting(false);
    }
  };

  const cancelDemo = async () => {
    await api.delete(`/bookings/${demo.bookingId}`).catch(() => {});
    setDemo(null);
    setSubmitting(false);
  };







  if (loading) {
    return <div className="mx-auto h-96 max-w-6xl animate-pulse px-4 py-12" />;
  }

  if (!event) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <p role="alert" className="text-red-400">{error || "Event not found"}</p>
        <Link to="/" className="mt-6 inline-block text-accent hover:underline">
          Back to all events
        </Link>
      </div>
    );
  }

  const total = event.price * selected.length;

  const seatStatus = (seat) => {
    if (booked.includes(seat)) return "booked";
    if (selected.includes(seat)) return "selected";
    if (lockedByOthers.includes(seat)) return "held";
    return "available";
  };

  const seatClass = {
    booked: "cursor-not-allowed bg-slate-600 text-slate-400",
    selected: "bg-primary text-white",
    held: "cursor-not-allowed border border-accent/50 bg-accent/20 text-accent",
    available: "border border-slate-500 bg-surface hover:border-primary",
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link to={`/events/${id}`} className="text-muted hover:text-white">
        &larr; Back to event
      </Link>
      <h1 className="mt-4 font-heading text-3xl font-bold">{event.title}</h1>
      <p className="mt-1 text-muted">Choose your seats (up to {MAX_SEATS}). Seats are held for 5 minutes.</p>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="rounded-2xl bg-surface p-6">
          <div className="mx-auto mb-2 h-2 max-w-md rounded-full bg-accent" />
          <p className="mb-6 text-center text-sm text-muted">Stage</p>

          <div className="overflow-x-auto">
            <div className="mx-auto flex w-max flex-col gap-2">
              {ROWS.map((row) => (
                <div key={row} className="flex items-center gap-2">
                  <span className="w-5 text-sm text-muted">{row}</span>
                  {COLS.map((col) => {
                    const seat = `${row}${col}`;
                    const status = seatStatus(seat);
                    return (
                      <button
                        key={seat}
                        type="button"
                        disabled={status === "booked" || status === "held"}
                        onClick={() => toggleSeat(seat)}
                        aria-label={`Seat ${seat}, ${status}`}
                        aria-pressed={status === "selected"}
                        className={`h-10 w-10 shrink-0 rounded-lg text-xs transition ${seatClass[status]} ${
                          col === 6 ? "mr-6" : ""
                        }`}
                      >
                        {col}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm text-muted">
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border border-slate-500 bg-surface" /> Available
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-primary" /> Selected
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded border border-accent/50 bg-accent/20" /> Held by others
            </span>
            <span className="flex items-center gap-2">
              <span className="h-4 w-4 rounded bg-slate-600" /> Booked
            </span>
          </div>
        </div>

        <aside className="h-fit rounded-2xl bg-surface p-6 lg:sticky lg:top-6">
          <h2 className="font-heading text-xl font-semibold">Summary</h2>

          <div className="mt-5 flex flex-col gap-3">
            <div className="flex justify-between gap-4">
              <span className="text-muted">Seats</span>
              <span className="text-right">
                {selected.length ? [...selected].sort().join(", ") : "None selected"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Price per seat</span>
              <span>₹{event.price}</span>
            </div>
            {earliestExpiry && (
              <div className="flex justify-between">
                <span className="text-muted">Seat hold ends in</span>
                <span className="font-medium text-accent">{formatTime(earliestExpiry - now)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-600 pt-3 text-xl font-medium">
              <span>Total</span>
              <span>₹{total}</span>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
              {error}
            </p>
          )}

          <button
            onClick={handleConfirm}
            disabled={selected.length === 0 || submitting}
            className="mt-6 min-h-12 w-full rounded-lg bg-primary font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {submitting ? "Processing..." : `Pay ₹${total}`}
          </button>
          <p className="mt-3 text-center text-sm text-muted">Test mode: no real money is charged.</p>
        </aside>
      </div>


            {demo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="demo-title"
            className="w-full max-w-sm rounded-2xl bg-surface p-6"
          >
            <p className="text-sm font-medium text-accent">Demo mode: no real payment</p>
            <h2 id="demo-title" className="mt-2 font-heading text-2xl font-semibold">
              Pay ₹{demo.amount}
            </h2>
            <p className="mt-2 text-muted">
              This is a simulated payment screen for the portfolio demo. No money is charged.
            </p>
            <div className="mt-6 flex gap-3">
              <button onClick={cancelDemo} className="min-h-12 flex-1 rounded-lg border border-slate-600 hover:bg-bg">
                Cancel
              </button>
              <button onClick={payDemo} className="min-h-12 flex-1 rounded-lg bg-primary font-medium hover:bg-primary/90">
                Pay (demo)
              </button>
            </div>
          </div>
        </div>
      )}




    </div>
  );

  
}