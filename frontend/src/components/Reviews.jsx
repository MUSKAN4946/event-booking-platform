import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { Stars, StarInput } from "./StarRating";

const shortDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function Reviews({ eventId }) {
  const { user } = useAuth();
  const [data, setData] = useState({ reviews: [], average: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data: res } = await api.get(`/reviews/event/${eventId}`);
    setData(res);
    return res;
  }, [eventId]);

  useEffect(() => {
    let ignore = false;
    load()
      .then((res) => {
        if (ignore) return;
        const mine = user && res.reviews.find((r) => r.user?._id === user._id);
        if (mine) {
          setRating(mine.rating);
          setComment(mine.comment);
        }
      })
      .catch(() => {
        if (!ignore) setError("Could not load reviews.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [load, user]);

  const mine = user ? data.reviews.find((r) => r.user?._id === user._id) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!rating) {
      setError("Please choose a star rating.");
      return;
    }
    setSaving(true);
    try {
      await api.post(`/reviews/event/${eventId}`, { rating, comment });
      await load();
      setMessage("Thanks, your review is saved.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save your review.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (review) => {
    if (!window.confirm("Delete your review?")) return;
    setError("");
    setMessage("");
    try {
      await api.delete(`/reviews/${review._id}`);
      setRating(0);
      setComment("");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete the review.");
    }
  };

  return (
    <section className="mt-16">
      <div className="flex flex-wrap items-center gap-4">
        <h2 className="font-heading text-2xl font-bold">Reviews</h2>
        {data.count > 0 && (
          <div className="flex items-center gap-2 text-muted">
            <Stars value={data.average} />
            <span>
              {data.average} ({data.count} {data.count === 1 ? "review" : "reviews"})
            </span>
          </div>
        )}
      </div>

      {user ? (
        <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4 rounded-2xl bg-surface p-6">
          <h3 className="font-heading text-lg font-semibold">
            {mine ? "Your review" : "Write a review"}
          </h3>
          <StarInput value={rating} onChange={setRating} />
          <div className="flex flex-col gap-2">
            <label htmlFor="comment">Comment (optional)</label>
            <textarea
              id="comment"
              rows={3}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="rounded-lg border border-slate-600 bg-bg px-4 py-3 focus:border-primary focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="rounded-lg bg-green-500/10 px-4 py-3 text-green-400">
              {message}
            </p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="min-h-12 rounded-lg bg-primary px-6 font-medium hover:bg-primary/90 disabled:opacity-60"
            >
              {saving ? "Saving..." : mine ? "Update review" : "Submit review"}
            </button>
            {mine && (
              <button
                type="button"
                onClick={() => handleDelete(mine)}
                className="min-h-12 rounded-lg border border-red-500/50 px-6 text-red-400 hover:bg-red-500/10"
              >
                Delete review
              </button>
            )}
          </div>
          <p className="text-sm text-muted">Only people with a confirmed booking can review an event.</p>
        </form>
      ) : (
        <p className="mt-6 rounded-2xl bg-surface p-6 text-muted">
          <Link to="/login" className="text-accent hover:underline">
            Login
          </Link>{" "}
          to write a review.
        </p>
      )}

      {loading ? (
        <div className="mt-6 h-24 animate-pulse rounded-2xl bg-surface" />
      ) : data.reviews.length === 0 ? (
        <p className="mt-6 text-muted">No reviews yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {data.reviews.map((r) => (
            <li key={r._id} className="rounded-2xl bg-surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{r.user?.name ?? "Deleted user"}</span>
                <span className="text-sm text-muted">{shortDate(r.createdAt)}</span>
              </div>
              <div className="mt-2">
                <Stars value={r.rating} size={16} />
              </div>
              {r.comment && <p className="mt-3 text-muted">{r.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
