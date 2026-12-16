import { Link } from "react-router-dom";
import { Stars } from "./StarRating";

export const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export default function EventCard({ event }) {
  return (
    <Link
      to={`/events/${event._id}`}
      className="group flex flex-col overflow-hidden rounded-2xl bg-surface transition hover:-translate-y-1 hover:shadow-xl hover:shadow-black/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
    >
      {event.imageUrl ? (
        <img src={event.imageUrl} alt="" loading="lazy" className="h-44 w-full object-cover" />
      ) : (
        <div className="flex h-44 items-center justify-center bg-slate-700 font-heading text-2xl font-semibold text-muted">
          {event.category}
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 p-5">
        <span className="text-sm font-medium text-accent">{event.category}</span>
        <h3 className="font-heading text-xl font-semibold group-hover:text-primary">
          {event.title}
        </h3>
        {event.rating?.count > 0 && (
          <div className="flex items-center gap-2 text-sm text-muted">
            <Stars value={event.rating.average} size={16} />
            <span>
              {event.rating.average} ({event.rating.count})
            </span>
          </div>
        )}
        <p className="text-muted">{formatDate(event.date)}</p>
        <p className="text-muted">
          {event.venue}, {event.city}
        </p>
        <p className="mt-auto pt-2 text-lg font-medium">From ₹{event.price}</p>
      </div>
    </Link>
  );
}
