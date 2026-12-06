import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import api from "../../api/axios";

const CATEGORIES = ["Music", "Comedy", "Tech", "Sports", "Other"];
const inputClass =
  "min-h-12 w-full rounded-lg border border-slate-600 bg-bg px-4 focus:border-primary focus:outline-none";

const toLocalInput = (date) => {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

export default function EventForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);

  const [form, setForm] = useState({
    title: "",
    description: "",
    category: "Music",
    venue: "",
    city: "",
    date: "",
    price: "",
    imageUrl: "",
  });
  const [loading, setLoading] = useState(editing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    let ignore = false;
    api
      .get(`/events/${id}`)
      .then(({ data }) => {
        if (ignore) return;
        setForm({
          title: data.title,
          description: data.description || "",
          category: data.category,
          venue: data.venue,
          city: data.city,
          date: toLocalInput(data.date),
          price: String(data.price),
          imageUrl: data.imageUrl || "",
        });
      })
      .catch(() => {
        if (!ignore) setError("Could not load this event.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [id, editing]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    const payload = {
      ...form,
      price: Number(form.price),
      date: new Date(form.date).toISOString(),
      totalSeats: 96,
    };
    try {
      if (editing) {
        await api.put(`/events/${id}`, payload);
      } else {
        await api.post("/events", payload);
      }
      navigate("/admin/events");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save the event.");
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="mx-auto h-96 max-w-2xl animate-pulse px-4 py-12" />;
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <Link to="/admin/events" className="text-muted hover:text-white">
        &larr; All events
      </Link>
      <h1 className="mt-4 font-heading text-3xl font-bold">{editing ? "Edit event" : "New event"}</h1>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5 rounded-2xl bg-surface p-6">
        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="title">Title</label>
          <input id="title" name="title" required value={form.title} onChange={handleChange} className={inputClass} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            value={form.description}
            onChange={handleChange}
            className="rounded-lg border border-slate-600 bg-bg px-4 py-3 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="category">Category</label>
            <select id="category" name="category" value={form.category} onChange={handleChange} className={inputClass}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="price">Price per seat (₹)</label>
            <input id="price" name="price" type="number" min="0" required value={form.price} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <label htmlFor="venue">Venue</label>
            <input id="venue" name="venue" required value={form.venue} onChange={handleChange} className={inputClass} />
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="city">City</label>
            <input id="city" name="city" required value={form.city} onChange={handleChange} className={inputClass} />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="date">Date and time</label>
          <input id="date" name="date" type="datetime-local" required value={form.date} onChange={handleChange} className={inputClass} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="imageUrl">Image URL (optional)</label>
          <input id="imageUrl" name="imageUrl" type="url" value={form.imageUrl} onChange={handleChange} className={inputClass} />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="min-h-12 rounded-lg bg-primary font-medium hover:bg-primary/90 disabled:opacity-60"
        >
          {saving ? "Saving..." : editing ? "Save changes" : "Create event"}
        </button>
      </form>
    </div>
  );
}