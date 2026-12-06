import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PasswordInput from "../components/PasswordInput";

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signup(form.name, form.email, form.password);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-16">
      <h1 className="font-heading text-3xl font-bold">Create your account</h1>
      <p className="mt-2 text-muted">Sign up to start booking events.</p>

      <form onSubmit={handleSubmit} className="mt-8 flex flex-col gap-5 rounded-2xl bg-surface p-6">
        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 px-4 py-3 text-red-400">
            {error}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            name="name"
            type="text"
            required
            value={form.name}
            onChange={handleChange}
            className="min-h-12 rounded-lg border border-slate-600 bg-bg px-4 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            name="email"
            type="email"
            required
            value={form.email}
            onChange={handleChange}
            className="min-h-12 rounded-lg border border-slate-600 bg-bg px-4 focus:border-primary focus:outline-none"
          />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="password">Password (min 6 characters)</label>
          <PasswordInput
            id="password"
            name="password"
            minLength={6}
            autoComplete="new-password"
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="min-h-12 rounded-lg bg-primary font-medium hover:bg-primary/90 disabled:opacity-60"
        >
          {loading ? "Creating account..." : "Sign up"}
        </button>
      </form>

      <p className="mt-6 text-center text-muted">
        Already have an account?{" "}
        <Link to="/login" className="text-accent hover:underline">
          Login
        </Link>
      </p>
    </div>
  );
}