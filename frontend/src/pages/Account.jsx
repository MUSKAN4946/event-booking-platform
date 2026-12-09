import { useState } from "react";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import PasswordInput from "../components/PasswordInput";

export default function Account() {
  const { user } = useAuth();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await api.put("/auth/password", form);
      setMessage("Password updated.");
      setForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="font-heading text-3xl font-bold">My account</h1>
      <p className="mt-2 text-muted">
        {user.name} · {user.email}
      </p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5 rounded-2xl bg-surface p-6">
        <h2 className="font-heading text-xl font-semibold">Change password</h2>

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
          <label htmlFor="currentPassword">Current password</label>
          <PasswordInput
            id="currentPassword"
            name="currentPassword"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={handleChange}
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="newPassword">New password (min 8 characters)</label>
          <PasswordInput
            id="newPassword"
            name="newPassword"
            minLength={8}
            autoComplete="new-password"
            value={form.newPassword}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 rounded-lg bg-primary font-medium hover:bg-primary/90 disabled:opacity-60"
        >
          {loading ? "Updating..." : "Update password"}
        </button>
      </form>
    </div>
  );
}