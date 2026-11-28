"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

const ACTIONS = {
  "project.created": "created a project",
  "project.updated": "updated a project",
  "project.deleted": "deleted a project",
  "member.invited": "invited a member",
  "member.role_changed": "changed a member's role",
};

function timeAgo(date) {
  const mins = Math.floor((Date.now() - new Date(date)) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return new Date(date).toLocaleDateString();
}

export default function OverviewPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/dashboard/stats").then(setStats).catch((e) => setError(e.message));
  }, []);

  const cards = stats && [
    { label: "Team members", value: stats.totalMembers },
    { label: "Active projects", value: stats.activeProjects },
    { label: "All projects", value: stats.totalProjects },
  ];

  return (
    <div className="max-w-4xl">
      <h1 className="text-xl font-semibold">Welcome back, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-sm text-muted">Here's where your organization stands today.</p>

      {error && <p role="alert" className="mt-6 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {(cards || [1, 2, 3]).map((c, i) => (
          <div key={c.label || i} className="rounded-lg border border-line bg-white p-5">
            {cards ? (
              <>
                <p className="text-3xl font-semibold tabular-nums">{c.value}</p>
                <p className="mt-1 text-sm text-muted">{c.label}</p>
              </>
            ) : (
              <div className="animate-pulse space-y-2" aria-hidden>
                <div className="h-8 w-12 rounded bg-line" />
                <div className="h-4 w-24 rounded bg-line" />
              </div>
            )}
          </div>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="text-sm font-semibold">Recent activity</h2>
        <div className="mt-3 rounded-lg border border-line bg-white">
          {!stats && <p className="p-5 text-sm text-muted">Loading activity…</p>}
          {stats && stats.recentActivity.length === 0 && (
            <p className="p-5 text-sm text-muted">Nothing yet. Activity appears here when someone creates a project or invites a member.</p>
          )}
          {stats && stats.recentActivity.length > 0 && (
            <ul className="divide-y divide-line">
              {stats.recentActivity.map((a) => (
                <li key={a._id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <span>
                    <span className="font-medium">{a.actorId?.name || "Someone"}</span>{" "}
                    {ACTIONS[a.action] || a.action}
                  </span>
                  <time className="shrink-0 text-xs text-muted" dateTime={a.createdAt}>{timeAgo(a.createdAt)}</time>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
