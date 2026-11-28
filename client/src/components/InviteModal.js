"use client";
import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "@/lib/api";

export default function InviteModal({ orgId, isOwner, onClose, onInvited }) {
  const [values, setValues] = useState({ name: "", email: "", role: "member" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null); // { email, tempPassword }
  const [copied, setCopied] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    nameRef.current?.focus();
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // Refresh the list once the modal closes, so the new member appears.
  function close() {
    if (result) onInvited();
    else onClose();
  }

  async function submit(e) {
    e.preventDefault();
    setErrors({});
    setFormError("");
    setSaving(true);
    try {
      const data = await api(`/organizations/${orgId}/members`, { method: "POST", body: values });
      setResult({ email: values.email, tempPassword: data.tempPassword });
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields);
      else setFormError(err.message);
    }
    setSaving(false);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(result.tempPassword);
      setCopied(true);
    } catch {
      /* clipboard blocked: the password is still visible to copy by hand */
    }
  }

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-ink/40 p-4" onMouseDown={close}>
      <div
        role="dialog" aria-modal="true" aria-labelledby="invite-title"
        className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        {result ? (
          <>
            <h2 id="invite-title" className="text-lg font-semibold">Member added</h2>
            <p className="mt-2 text-sm text-muted">
              Share these sign-in details with <span className="font-medium text-ink">{result.email}</span>.
              The password is shown only once.
            </p>
            <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-line bg-paper px-3 py-2">
              <code className="break-all text-sm">{result.tempPassword}</code>
              <button onClick={copy} className="btn-ghost shrink-0">{copied ? "Copied" : "Copy"}</button>
            </div>
            <div className="mt-5 flex justify-end">
              <button className="btn" onClick={close}>Done</button>
            </div>
          </>
        ) : (
          <>
            <h2 id="invite-title" className="text-lg font-semibold">Invite a member</h2>
            <form onSubmit={submit} noValidate className="mt-4 space-y-4">
              {formError && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}

              <div>
                <label htmlFor="i-name" className="mb-1 block text-sm font-medium">Name</label>
                <input
                  id="i-name" ref={nameRef} value={values.name}
                  onChange={(e) => setValues({ ...values, name: e.target.value })}
                  className={`input ${errors.name ? "input-error" : ""}`}
                />
                {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name[0]}</p>}
              </div>

              <div>
                <label htmlFor="i-email" className="mb-1 block text-sm font-medium">Email</label>
                <input
                  id="i-email" type="email" value={values.email}
                  onChange={(e) => setValues({ ...values, email: e.target.value })}
                  className={`input ${errors.email ? "input-error" : ""}`}
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email[0]}</p>}
              </div>

              {isOwner && (
                <div>
                  <label htmlFor="i-role" className="mb-1 block text-sm font-medium">Role</label>
                  <select
                    id="i-role" value={values.role}
                    onChange={(e) => setValues({ ...values, role: e.target.value })} className="input"
                  >
                    <option value="member">Member</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={close} className="btn-ghost">Cancel</button>
                <button className="btn" disabled={saving}>{saving ? "Adding…" : "Add member"}</button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
