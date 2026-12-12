import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../api/axios";
import PasswordInput from "../components/PasswordInput";

export default function ResetPassword() {
  const { token } = useParams();
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const { data } = await api.post(`/auth/reset-password/${token}`, { password });
      setMessage(data.message);
      setPassword("");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="font-heading text-3xl font-bold">Choose a new password</h1>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5 rounded-2xl bg-surface p-6">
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

        <div className="flex flex-col gap-2">
          <label htmlFor="password">New password (min 8 characters)</label>
          <PasswordInput
            id="password"
            name="password"
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>

        <button
          type="submit"
          disabled={loading || Boolean(message)}
          className="min-h-12 rounded-lg bg-primary font-medium hover:bg-primary/90 disabled:opacity-60"
        >
          {loading ? "Saving..." : "Reset password"}
        </button>
      </form>

      <Link to="/login" className="mt-6 text-center text-accent hover:underline">
        Go to login
      </Link>
    </div>
  );
}
