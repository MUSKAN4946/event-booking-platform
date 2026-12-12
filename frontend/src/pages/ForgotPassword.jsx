import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/axios";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const { data } = await api.post("/auth/forgot-password", { email });
      setMessage(data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="font-heading text-3xl font-bold">Forgot password</h1>
      <p className="mt-2 text-muted">Enter your email and we will send you a reset link.</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5 rounded-2xl bg-surface p-6">
        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
            {error}
          </p>
        )}
        {message && (
          <p role="status" className="rounded-lg bg-green-500/10 px-4 py-3 text-green-400">
            {message} Check your spam folder too.
          </p>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-12 rounded-lg border border-slate-600 bg-bg px-4 focus:border-primary focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 rounded-lg bg-primary font-medium hover:bg-primary/90 disabled:opacity-60"
        >
          {loading ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <Link to="/login" className="mt-6 text-center text-accent hover:underline">
        Back to login
      </Link>
    </div>
  );
}
