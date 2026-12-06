import { useEffect, useState } from "react";
import api from "../api/axios";
import EventCard from "../components/EventCard";

const CATEGORIES = ["All", "Music", "Comedy", "Tech", "Sports", "Other"];

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(query);
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [query]);

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError("");
    api
      .get("/events", {
        params: {
          search: search || undefined,
          category: category === "All" ? undefined : category,
          page,
          limit: 6,
        },
      })
      .then(({ data }) => {
        if (!ignore) {
          setEvents(data.events);
          setPages(data.pages);
        }
      })
      .catch(() => {
        if (!ignore) setError("Could not load events. Please try again.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [search, category, page]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
            <section className="flex flex-col gap-6">
        <div className="rounded-3xl bg-surface px-6 py-12 sm:px-12 sm:py-16">
          <p className="font-medium text-accent">Live events near you</p>
          <h1 className="mt-3 max-w-2xl font-heading text-4xl font-bold sm:text-5xl">
            Find your next live experience
          </h1>
          <p className="mt-4 max-w-xl text-muted">
            Concerts, comedy, tech talks and more. Pick your seats and book in a minute.
          </p>
        </div>
        
        <div>
          <label htmlFor="search" className="sr-only">
            Search events
          </label>
          <input
            id="search"
            type="search"
            placeholder="Search events by name"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="min-h-12 w-full max-w-lg rounded-lg border border-slate-600 bg-surface px-4 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => {
                setCategory(c);
                setPage(1);
              }}
              aria-pressed={category === c}
              className={`min-h-11 rounded-full px-5 transition ${
                category === c
                  ? "bg-primary text-white"
                  : "bg-surface text-muted hover:text-white"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-10">
        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
            {error}
          </p>
        )}

        {loading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-surface" />
            ))}
          </div>
        ) : events.length === 0 && !error ? (
          <div className="rounded-2xl bg-surface p-10 text-center">
            <h2 className="font-heading text-xl font-semibold">No events found</h2>
            <p className="mt-2 text-muted">Try a different search or category.</p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        )}

        {pages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              onClick={() => setPage(page - 1)}
              disabled={page === 1}
              className="min-h-11 rounded-lg bg-surface px-5 hover:bg-slate-700 disabled:opacity-40"
            >
              Previous
            </button>
            <span className="text-muted">
              Page {page} of {pages}
            </span>
            <button
              onClick={() => setPage(page + 1)}
              disabled={page === pages}
              className="min-h-11 rounded-lg bg-surface px-5 hover:bg-slate-700 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        )}
      </section>
    </div>
  );
}