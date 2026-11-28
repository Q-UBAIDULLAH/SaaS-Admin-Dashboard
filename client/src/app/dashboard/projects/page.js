"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import ProjectModal, { STATUS_LABELS } from "@/components/ProjectModal";

const BADGE = {
  active: "bg-accent-soft text-accent",
  on_hold: "bg-amber-50 text-amber-800",
  completed: "bg-slate-100 text-slate-700",
};

export default function ProjectsPage() {
  const { user, role } = useAuth();
  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(null); // null | { project?: {...} }
  const [confirmId, setConfirmId] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const canEdit = (p) => role !== "member" || p.createdBy?._id === user._id;
  const canDelete = role === "owner" || role === "admin";

  // Debounce search so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => { setDebouncedQ(q); setPage(1); }, 300);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 8 });
    if (debouncedQ) params.set("q", debouncedQ);
    if (status) params.set("status", status);

    api(`/projects?${params}`)
      .then((d) => { if (!cancelled) { setData(d); setError(""); } })
      .catch((e) => !cancelled && setError(e.message))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [debouncedQ, status, page, refreshKey]);

  const refresh = useCallback(() => setRefreshKey((k) => k + 1), []);

  async function remove(id) {
    try {
      await api(`/projects/${id}`, { method: "DELETE" });
      setConfirmId(null);
      // If we deleted the last row on this page, step back one page.
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else refresh();
    } catch (e) {
      setError(e.message);
      setConfirmId(null);
    }
  }

  const filtering = debouncedQ || status;

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Projects</h1>
          <p className="mt-1 text-sm text-muted">{data ? `${data.total} in total` : "Loading…"}</p>
        </div>
        <button className="btn" onClick={() => setModal({})}>New project</button>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <input
          type="search" placeholder="Search by name" aria-label="Search projects"
          value={q} onChange={(e) => setQ(e.target.value)} className="input max-w-xs"
        />
        <select
          aria-label="Filter by status" value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input w-auto"
        >
          <option value="">All statuses</option>
          {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>

      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className={`mt-4 overflow-x-auto rounded-lg border border-line bg-white ${loading && data ? "opacity-60" : ""}`}>
        {!data && loading && <p className="p-6 text-sm text-muted">Loading projects…</p>}

        {data && data.items.length === 0 && (
          <div className="p-8 text-center">
            <p className="font-medium">{filtering ? "No projects match your search" : "No projects yet"}</p>
            <p className="mt-1 text-sm text-muted">
              {filtering ? "Try a different name or clear the filter." : "Create your first project to get started."}
            </p>
            {!filtering && <button className="btn mt-4" onClick={() => setModal({})}>New project</button>}
          </div>
        )}

        {data && data.items.length > 0 && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Created by</th>
                <th className="px-5 py-3 font-medium">Created</th>
                <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((p) => (
                <tr key={p._id}>
                  <td className="px-5 py-3">
                    <p className="font-medium">{p.name}</p>
                    {p.description && <p className="max-w-xs truncate text-xs text-muted">{p.description}</p>}
                  </td>
                  <td className="px-5 py-3">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${BADGE[p.status]}`}>{STATUS_LABELS[p.status]}</span>
                  </td>
                  <td className="px-5 py-3">{p.createdBy?.name || "Removed user"}</td>
                  <td className="px-5 py-3 whitespace-nowrap text-muted">{new Date(p.createdAt).toLocaleDateString()}</td>
                  <td className="px-5 py-3 text-right whitespace-nowrap">
                    {confirmId === p._id ? (
                      <span className="text-sm">
                        Delete this project?{" "}
                        <button onClick={() => remove(p._id)} className="font-medium text-red-600 hover:underline">Delete</button>{" "}
                        <button onClick={() => setConfirmId(null)} className="text-muted hover:underline">Keep</button>
                      </span>
                    ) : (
                      <>
                        {canEdit(p) && <button onClick={() => setModal({ project: p })} className="btn-ghost">Edit</button>}
                        {canDelete && <button onClick={() => setConfirmId(p._id)} className="btn-ghost hover:text-red-600">Delete</button>}
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">Page {data.page} of {data.pages}</span>
          <div className="flex gap-2">
            <button className="btn-ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
            <button className="btn-ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        </div>
      )}

      {modal && (
        <ProjectModal
          project={modal.project}
          onClose={() => setModal(null)}
          onSaved={() => { setModal(null); refresh(); }}
        />
      )}
    </div>
  );
}
