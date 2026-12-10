import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { formatDate } from "../../components/EventCard";

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    api
      .get("/events", { params: { limit: 50, includePast: true } })
      .then(({ data }) => {
        if (!ignore) setEvents(data.events);
      })
      .catch(() => {
        if (!ignore) setError("Could not load events.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  const handleDelete = async (event) => {
    if (!window.confirm(`Delete "${event.title}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/events/${event._id}`);
      setEvents((prev) => prev.filter((e) => e._id !== event._id));
    } catch {
      setError("Could not delete the event. Please try again.");
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link to="/admin" className="text-muted hover:text-white">
        &larr; Dashboard
      </Link>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-bold">Manage events</h1>
        <Link
          to="/admin/events/new"
          className="flex min-h-11 items-center rounded-lg bg-primary px-6 font-medium hover:bg-primary/90"
        >
          New event
        </Link>
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
          {error}
        </p>
      )}

      {loading ? (
        <div className="mt-8 flex flex-col gap-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <p className="mt-8 rounded-2xl bg-surface p-8 text-center text-muted">
          No events yet. Create your first one.
        </p>
      ) : (
        <ul className="mt-8 flex flex-col gap-4">
          {events.map((e) => (
            <li
              key={e._id}
              className="flex flex-col gap-4 rounded-2xl bg-surface p-5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <h2 className="font-heading text-lg font-semibold">{e.title}</h2>
                <p className="text-muted">
                  {formatDate(e.date)} · {e.venue}, {e.city} · ₹{e.price}
                </p>
              </div>
              <div className="flex gap-3">
                <Link
                  to={`/admin/events/${e._id}/edit`}
                  className="flex min-h-11 items-center rounded-lg border border-slate-600 px-5 hover:bg-bg"
                >
                  Edit
                </Link>
                <button
                  onClick={() => handleDelete(e)}
                  className="min-h-11 rounded-lg border border-red-500/50 px-5 text-red-400 hover:bg-red-500/10"
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}