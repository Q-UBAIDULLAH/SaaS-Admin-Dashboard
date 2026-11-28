"use client";
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";

export const STATUS_LABELS = { active: "Active", on_hold: "On hold", completed: "Completed" };

export default function ProjectModal({ project, onClose, onSaved }) {
  const editing = !!project;
  const [values, setValues] = useState({
    name: project?.name || "",
    description: project?.description || "",
    status: project?.status || "active",
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setFormError("");
    setSaving(true);
    try {
      if (editing) await api(`/projects/${project._id}`, { method: "PATCH", body: values });
      else await api("/projects", { method: "POST", body: values });
      onSaved();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields);
      else setFormError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-ink/40 p-4" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 id="project-modal-title" className="text-lg font-semibold">{editing ? "Edit project" : "New project"}</h2>

        <form onSubmit={submit} noValidate className="mt-4 space-y-4">
          {formError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

          <div>
            <label htmlFor="p-name" className="mb-1 block text-sm font-medium">Name</label>
            <input
              id="p-name" ref={nameRef} value={values.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              className={`input ${errors.name ? "input-error" : ""}`}
            />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name[0]}</p>}
          </div>

          <div>
            <label htmlFor="p-desc" className="mb-1 block text-sm font-medium">Description</label>
            <textarea
              id="p-desc" rows={3} value={values.description}
              onChange={(e) => setValues({ ...values, description: e.target.value })}
              className={`input ${errors.description ? "input-error" : ""}`}
            />
            {errors.description && <p className="mt-1 text-xs text-red-600">{errors.description[0]}</p>}
          </div>

          <div>
            <label htmlFor="p-status" className="mb-1 block text-sm font-medium">Status</label>
            <select
              id="p-status" value={values.status}
              onChange={(e) => setValues({ ...values, status: e.target.value })}
              className="input"
            >
              {Object.entries(STATUS_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button className="btn" disabled={saving}>{saving ? "Saving…" : editing ? "Save changes" : "Create project"}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
