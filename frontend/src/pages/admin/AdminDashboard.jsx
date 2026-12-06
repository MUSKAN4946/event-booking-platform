import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import { formatDate } from "../../components/EventCard";

function Stat({ label, value }) {
  return (
    <div className="rounded-2xl bg-surface p-5">
      <p className="text-muted">{label}</p>
      <p className="mt-2 font-heading text-3xl font-semibold">{value}</p>
    </div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let ignore = false;
    Promise.all([api.get("/admin/stats"), api.get("/admin/bookings")])
      .then(([statsRes, bookingsRes]) => {
        if (ignore) return;
        setStats(statsRes.data);
        setBookings(bookingsRes.data);
      })
      .catch(() => {
        if (!ignore) setError("Could not load dashboard data.");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  if (loading) {
    return <div className="mx-auto h-96 max-w-6xl animate-pulse px-4 py-12" />;
  }

  if (error || !stats) {
    return (
      <p role="alert" className="mx-auto max-w-6xl px-4 py-16 text-center text-red-400">
        {error || "No data"}
      </p>
    );
  }

  const maxRevenue = Math.max(1, ...stats.perEvent.map((e) => e.revenue));

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-bold">Admin dashboard</h1>
        <Link
          to="/admin/events"
          className="flex min-h-11 items-center rounded-lg bg-primary px-6 font-medium hover:bg-primary/90"
        >
          Manage events
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Stat label="Events" value={stats.totalEvents} />
        <Stat label="Users" value={stats.totalUsers} />
        <Stat label="Bookings" value={stats.totalBookings} />
        <Stat label="Seats sold" value={stats.totalSeats} />
        <Stat label="Revenue" value={`₹${stats.totalRevenue}`} />
      </div>

      <section className="mt-10 rounded-2xl bg-surface p-6">
        <h2 className="font-heading text-xl font-semibold">Revenue by event</h2>
        {stats.perEvent.length === 0 ? (
          <p className="mt-4 text-muted">No confirmed bookings yet.</p>
        ) : (
          <ul className="mt-5 flex flex-col gap-4">
            {stats.perEvent.map((e) => (
              <li key={e.eventId}>
                <div className="flex justify-between gap-4">
                  <span>{e.title}</span>
                  <span className="text-muted">
                    ₹{e.revenue} · {e.seats} seats
                  </span>
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-bg">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${(e.revenue / maxRevenue) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-xl font-semibold">Recent bookings</h2>
        <div className="mt-4 overflow-x-auto rounded-2xl bg-surface">
          <table className="w-full min-w-[640px] text-left">
            <thead className="text-muted">
              <tr>
                <th scope="col" className="p-4 font-medium">User</th>
                <th scope="col" className="p-4 font-medium">Event</th>
                <th scope="col" className="p-4 font-medium">Seats</th>
                <th scope="col" className="p-4 font-medium">Amount</th>
                <th scope="col" className="p-4 font-medium">Status</th>
                <th scope="col" className="p-4 font-medium">Booked on</th>
              </tr>
            </thead>
            <tbody>
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-muted">
                    No bookings yet.
                  </td>
                </tr>
              )}
              {bookings.map((b) => (
                <tr key={b._id} className="border-t border-slate-700">
                  <td className="p-4">
                    {b.user ? b.user.name : "Deleted user"}
                    {b.user && <div className="text-sm text-muted">{b.user.email}</div>}
                  </td>
                  <td className="p-4">{b.event ? b.event.title : "Event removed"}</td>
                  <td className="p-4">{b.seats.join(", ")}</td>
                  <td className="p-4">₹{b.totalPrice}</td>
                  <td className="p-4 capitalize">{b.status}</td>
                  <td className="p-4">{formatDate(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}