import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Container,
  GitBranch,
  Lock,
  Moon,
  QrCode,
  ShieldCheck,
  Sun,
  UserCheck
} from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import { useAuth } from "../../context/AuthContext";

export function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();

  const portalLink =
    user?.role === "ADMIN"
      ? "/admin"
      : user?.role === "FACULTY"
        ? "/faculty"
        : user?.role === "STUDENT"
          ? "/student"
          : "/login";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-blue-50/40 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
      <header className="sticky top-0 z-20 glass-panel border-b border-slate-200/70 dark:border-slate-800/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/25">
              <UserCheck className="h-5 w-5" />
            </div>
            <span className="font-bold text-lg tracking-tight bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              SmartAttend
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <Link
              to={portalLink}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold shadow-md shadow-blue-500/25 hover:opacity-95 transition-opacity"
            >
              <span>{user ? "Go to Dashboard" : "Sign In"}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-20">
        <section className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-semibold">
            <Container className="h-3.5 w-3.5" />
            <span>Containerized EdTech Attendance Platform • PostgreSQL • CI/CD</span>
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
            Smart QR Attendance with{" "}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 bg-clip-text text-transparent">
              Production DevOps
            </span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
            Centralized portals for Administrators, Faculty, and Students. Generate expiring
            cryptographic QR sessions, prevent duplicate submissions, track real-time attendance
            analytics, and deploy reliably via Docker and GitHub Actions.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 text-white font-semibold shadow-xl shadow-blue-500/25 hover:opacity-95 transition-all"
            >
              <span>Launch Portal</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#capabilities"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <span>Explore Architecture</span>
            </a>
          </div>
        </section>

        <section id="capabilities" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: <QrCode className="h-6 w-6 text-blue-600" />,
              title: "Cryptographic QR Sessions",
              desc: "Faculty start subject-specific sessions backed by SHA-256 hashed 256-bit tokens, automatic expiry, and PostgreSQL unique constraints."
            },
            {
              icon: <ShieldCheck className="h-6 w-6 text-violet-600" />,
              title: "Role-Based Access Control",
              desc: "Dedicated Admin, Faculty, and Student workspaces enforced server-side via JWT verification, token revocation, and RBAC middleware."
            },
            {
              icon: <BarChart3 className="h-6 w-6 text-indigo-600" />,
              title: "Live Analytics & CSV Export",
              desc: "Real-time database aggregations for monthly trends, subject-wise attendance, low-attendance alerts, and downloadable CSV reports."
            },
            {
              icon: <Lock className="h-6 w-6 text-emerald-600" />,
              title: "Audit-Logged Corrections",
              desc: "Manual attendance adjustments require documented reasons and record immutable audit entries with actor, entity, and timestamp."
            },
            {
              icon: <Container className="h-6 w-6 text-blue-600" />,
              title: "Multi-Stage Docker & Compose",
              desc: "Non-root Alpine containers for React/Nginx, Express/Prisma API, and persistent PostgreSQL with health checks."
            },
            {
              icon: <GitBranch className="h-6 w-6 text-violet-600" />,
              title: "Automated GitHub Actions CI/CD",
              desc: "Automated linting, Jest + Supertest integration tests, builds, and SHA-tagged Docker Hub releases on main branch."
            }
          ].map((card) => (
            <div key={card.title} className="card-surface p-6 space-y-3 hover:shadow-md">
              <div className="h-11 w-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                {card.icon}
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{card.title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {card.desc}
              </p>
            </div>
          ))}
        </section>

        <section className="card-surface p-8 bg-gradient-to-r from-blue-600/5 via-indigo-600/5 to-violet-600/5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                role: "Administrator",
                points: ["Manage students, faculty & departments", "Assign subjects & academic years", "Inspect system audit logs & exports"]
              },
              {
                role: "Faculty",
                points: ["Launch timed QR attendance sessions", "Monitor live student check-ins", "Perform audited manual corrections"]
              },
              {
                role: "Student",
                points: ["Scan live QR codes via camera/token", "Track subject-wise percentages", "Receive low-attendance notifications"]
              }
            ].map((portal) => (
              <div key={portal.role} className="space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white">{portal.role} Portal</h4>
                <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  {portal.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
