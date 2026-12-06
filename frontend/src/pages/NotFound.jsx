import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center">
      <h1 className="font-heading text-5xl font-bold">404</h1>
      <p className="mt-4 text-muted">This page does not exist.</p>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-primary px-8 font-medium hover:bg-primary/90"
      >
        Back to home
      </Link>
    </div>
  );
}