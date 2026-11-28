"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { AuthContext } from "@/lib/auth";

export default function DashboardLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState(null);

  useEffect(() => {
    api("/me")
      .then(setMe)
      .catch(async () => {
        // Stale cookie: clear it first, otherwise middleware bounces us back here.
        await api("/auth/logout", { method: "POST" }).catch(() => {});
        router.replace("/login");
      });
  }, [router]);

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  if (!me) return <div className="p-8 text-sm text-muted">Loading your workspace…</div>;

  return (
    <AuthContext.Provider value={me}>
      <div className="min-h-screen md:flex">
        <aside className="border-b border-line bg-white md:min-h-screen md:w-60 md:border-b-0 md:border-r">
          <div className="px-5 py-4">
            <p className="font-semibold">{me.organization.name}</p>
            <p className="text-xs capitalize text-muted">{me.role}</p>
          </div>
          <nav className="flex gap-1 px-3 pb-3 md:flex-col">
            {[
              { href: "/dashboard", label: "Overview" },
              { href: "/dashboard/projects", label: "Projects" },
              { href: "/dashboard/members", label: "Members" },
            ].map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={pathname === l.href ? "page" : undefined}
                className={`rounded-md px-3 py-2 text-sm ${
                  pathname === l.href ? "bg-accent-soft font-medium text-accent" : "text-muted hover:bg-line/50 hover:text-ink"
                }`}
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="hidden px-3 md:absolute md:bottom-4 md:block md:w-52">
            <p className="truncate px-3 text-sm">{me.user.name}</p>
            <p className="truncate px-3 text-xs text-muted">{me.user.email}</p>
            <button onClick={logout} className="btn-ghost mt-2 w-full">Sign out</button>
          </div>
        </aside>

        <main className="flex-1 p-5 md:p-8">
          <div className="mb-4 flex justify-end md:hidden">
            <button onClick={logout} className="btn-ghost">Sign out</button>
          </div>
          {children}
        </main>
      </div>
    </AuthContext.Provider>
  );
}
