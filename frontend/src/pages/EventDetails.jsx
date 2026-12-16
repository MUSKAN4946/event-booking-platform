import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { formatDate } from "../components/EventCard";
import Reviews from "../components/Reviews";

export default function EventDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    api
      .get(`/events/${id}`)
      .then(({ data }) => {
        if (!ignore) setEvent(data);
      })
      .catch(() => {
        if (!ignore) setNotFound(true);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  const handleBook = () => {
    if (!user) {
      navigate("/login");
      return;
    }
    navigate(`/events/${id}/seats`);
  };

  if (loading) {
    return <div className="mx-auto h-96 max-w-6xl animate-pulse px-4 py-12" />;
  }

  if (notFound || !event) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center">
        <h1 className="font-heading text-3xl font-bold">Event not found</h1>
        <Link to="/" className="mt-6 inline-block text-accent hover:underline">
          Back to all events
        </Link>
      </div>
    );
  }

  const ended = new Date(event.date) <= new Date();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <Link to="/" className="text-muted hover:text-white">
        &larr; All events
      </Link>

      <div className="mt-6 grid gap-10 md:grid-cols-2">
        {event.imageUrl ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            className="h-80 w-full rounded-2xl object-cover md:h-full"
          />
        ) : (
          <div className="flex h-80 items-center justify-center rounded-2xl bg-slate-700 font-heading text-3xl font-semibold text-muted md:h-full">
            {event.category}
          </div>
        )}

        <div className="flex flex-col gap-5">
          <span className="font-medium text-accent">{event.category}</span>
          <h1 className="font-heading text-4xl font-bold">{event.title}</h1>
          <p className="text-lg text-muted">{formatDate(event.date)}</p>
          <p className="text-lg text-muted">
            {event.venue}, {event.city}
          </p>
          {event.description && <p className="leading-relaxed text-muted">{event.description}</p>}

          <div className="flex items-center justify-between rounded-xl bg-surface p-5">
            <span className="text-muted">Tickets from</span>
            <span className="text-2xl font-medium">₹{event.price}</span>
          </div>

          <button
            onClick={handleBook}
            disabled={ended}
            className="min-h-12 rounded-lg bg-primary px-8 font-medium hover:bg-primary/90 disabled:opacity-50"
          >
            {ended ? "Event ended" : user ? "Book now" : "Login to book"}
          </button>
        </div>
      </div>

      <Reviews eventId={id} />
    </div>
  );
}
