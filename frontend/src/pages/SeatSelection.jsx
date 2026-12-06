import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";

const ROWS = ["A", "B", "C", "D", "E", "F", "G", "H"];
const COLS = Array.from({ length: 12 }, (_, i) => i + 1);
const MAX_SEATS = 6;

export default function SeatSelection() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [booked, setBooked] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadBookedSeats = useCallback(async () => {
    const { data } = await api.get(`/bookings/event/${id}/seats`);
    setBooked(data.bookedSeats);
    return data.bookedSeats;
  }, [id]);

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

  const toggleSeat = (seat) => {
    setError("");
    if (selected.includes(seat)) {
      setSelected(selected.filter((s) => s !== seat));
    } else if (selected.length >= MAX_SEATS) {
      setError(`You can select at most ${MAX_SEATS} seats.`);
    } else {
      setSelected([...selected, seat]);
    }
  };

  const handleConfirm = async () => {
    setSubmitting(true);
    setError("");
    try {
      await api.post("/bookings", { eventId: id, seats: selected });
      navigate("/bookings");
    } catch (err) {
      if (err.response?.status === 409) {
        const nowBooked = await loadBookedSeats();
        setSelected(selected.filter((s) => !nowBooked.includes(s)));
        setError("Some seats were just booked by someone else. Please choose again.");
      } else {
        setError(err.response?.data?.message || "Booking failed. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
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

  const seatClass = (seat) => {
    if (booked.includes(seat)) return "cursor-not-allowed bg-slate-600 text-slate-400";
    if (selected.includes(seat)) return "bg-primary text-white";
    return "border border-slate-500 bg-surface hover:border-primary";
  };

  const seatStatus = (seat) => {
    if (booked.includes(seat)) return "booked";
    if (selected.includes(seat)) return "selected";
    return "available";
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link to={`/events/${id}`} className="text-muted hover:text-white">
        &larr; Back to event
      </Link>
      <h1 className="mt-4 font-heading text-3xl font-bold">{event.title}</h1>
      <p className="mt-1 text-muted">Choose your seats (up to {MAX_SEATS})</p>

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
                    return (
                      <button
                        key={seat}
                        type="button"
                        disabled={booked.includes(seat)}
                        onClick={() => toggleSeat(seat)}
                        aria-label={`Seat ${seat}, ${seatStatus(seat)}`}
                        aria-pressed={selected.includes(seat)}
                        className={`h-10 w-10 shrink-0 rounded-lg text-xs transition ${seatClass(seat)} ${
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
              <span className="h-4 w-4 rounded bg-slate-600" /> Booked
            </span>
          </div>
        </div>

        <aside className="h-fit rounded-2xl bg-surface p-6 lg:sticky lg:top-6">
          <h2 className="font-heading text-xl font-semibold">Summary</h2>

          <div className="mt-5 flex flex-col gap-3">
            <div className="flex justify-between gap-4">
              <span className="text-muted">Seats</span>
              <span className="text-right">{selected.length ? [...selected].sort().join(", ") : "None selected"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Price per seat</span>
              <span>₹{event.price}</span>
            </div>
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
            {submitting ? "Booking..." : "Confirm booking"}
          </button>
          <p className="mt-3 text-center text-sm text-muted">Payment will be added in an upcoming step.</p>
        </aside>
      </div>
    </div>
  );
}