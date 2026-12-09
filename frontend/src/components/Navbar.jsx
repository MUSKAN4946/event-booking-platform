import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <nav className="bg-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4">
        <Link to="/" className="font-heading text-2xl font-bold">
          EventHub
        </Link>

        {user ? (
          <div className="flex items-center gap-1 sm:gap-3">
            <Link to="/bookings" className="px-2 text-muted hover:text-white">
              Bookings
            </Link>


                        <Link to="/account" className="px-2 text-muted hover:text-white">
              Account
            </Link>


            {user.role === "admin" && (
              <Link to="/admin" className="px-2 text-accent hover:underline">
                Admin
              </Link>
            )}
            <span className="hidden text-muted md:inline">Hi, {user.name}</span>
            <button
              onClick={handleLogout}
              className="min-h-11 rounded-lg border border-slate-600 px-3 hover:bg-bg sm:px-4"
            >
              Logout
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1 sm:gap-3">
            <Link to="/login" className="px-3 text-muted hover:text-white">
              Login
            </Link>
            <Link
              to="/signup"
              className="flex min-h-11 items-center rounded-lg bg-primary px-4 font-medium hover:bg-primary/90 sm:px-5"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </nav>
  );
}