"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

export default function AuthForm({ title, subtitle, endpoint, fields, submitLabel, footer }) {
  const router = useRouter();
  const [values, setValues] = useState(() => Object.fromEntries(fields.map((f) => [f.name, ""])));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErrors({});
    setFormError("");
    setLoading(true);
    try {
      await api(endpoint, { method: "POST", body: values });
      router.replace("/dashboard");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length) setErrors(err.fields);
      else setFormError(err.message);
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4 rounded-lg border border-line bg-white p-6">
          {formError && (
            <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>
          )}
          {fields.map((f) => (
            <div key={f.name}>
              <label htmlFor={f.name} className="mb-1 block text-sm font-medium">{f.label}</label>
              <input
                id={f.name}
                name={f.name}
                type={f.type || "text"}
                autoComplete={f.autoComplete}
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                aria-invalid={!!errors[f.name]}
                className={`input ${errors[f.name] ? "input-error" : ""}`}
              />
              {errors[f.name] && <p className="mt-1 text-xs text-red-600">{errors[f.name][0]}</p>}
            </div>
          ))}
          <button className="btn w-full" disabled={loading}>{loading ? "Please wait…" : submitLabel}</button>
        </form>

        <p className="mt-4 text-center text-sm text-muted">
          {footer.text} <Link href={footer.href} className="font-medium text-accent hover:underline">{footer.link}</Link>
        </p>
      </div>
    </main>
  );
}
