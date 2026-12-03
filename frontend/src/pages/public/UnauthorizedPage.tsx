import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

export function UnauthorizedPage() {
  const { user } = useAuth();
  const target =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "FACULTY"
        ? "/faculty"
        : user?.role === "STUDENT"
          ? "/student"
          : "/login";

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="card-surface max-w-md w-full p-8 text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Access Denied</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Your current account role ({user?.role ?? "Guest"}) does not have permission to view this
          resource.
        </p>
        <Link
          to={target}
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold"
        >
          Return to My Portal
        </Link>
      </div>
    </div>
  );
}
