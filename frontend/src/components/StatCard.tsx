import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accent?: "blue" | "violet" | "emerald" | "amber" | "rose";
}

const ACCENT_CLASSES: Record<NonNullable<StatCardProps["accent"]>, string> = {
  blue: "from-blue-600 to-indigo-600 shadow-blue-500/20",
  violet: "from-violet-600 to-purple-600 shadow-violet-500/20",
  emerald: "from-emerald-500 to-teal-600 shadow-emerald-500/20",
  amber: "from-amber-500 to-orange-600 shadow-amber-500/20",
  rose: "from-rose-500 to-pink-600 shadow-rose-500/20"
};

export function StatCard({ title, value, subtitle, icon, accent = "blue" }: StatCardProps) {
  return (
    <div className="card-surface p-5 hover:shadow-md hover:-translate-y-0.5">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          )}
        </div>
        <div
          className={`h-11 w-11 rounded-xl bg-gradient-to-br ${ACCENT_CLASSES[accent]} text-white flex items-center justify-center shadow-lg shrink-0`}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
