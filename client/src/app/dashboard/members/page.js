"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import InviteModal from "@/components/InviteModal";

const ROLE_STYLE = {
  owner: "bg-accent text-white",
  admin: "bg-accent-soft text-accent",
  member: "bg-slate-100 text-slate-700",
};

export default function MembersPage() {
  const { organization, role, user } = useAuth();
  const [members, setMembers] = useState(null);
  const [error, setError] = useState("");
  const [inviting, setInviting] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const isOwner = role === "owner";
  const canInvite = role === "owner" || role === "admin";

  const load = useCallback(() => {
    api(`/organizations/${organization._id}/members`)
      .then((d) => { setMembers(d.members); setError(""); })
      .catch((e) => setError(e.message));
  }, [organization._id]);

  useEffect(load, [load]);

  async function changeRole(memberId, newRole) {
    setSavingId(memberId);
    setError("");
    try {
      await api(`/members/${memberId}/role`, { method: "PATCH", body: { role: newRole } });
      load();
    } catch (e) {
      setError(e.message);
    }
    setSavingId(null);
  }

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Members</h1>
          <p className="mt-1 text-sm text-muted">
            {members ? `${members.length} ${members.length === 1 ? "person" : "people"} in ${organization.name}` : "Loading…"}
          </p>
        </div>
        {canInvite && <button className="btn" onClick={() => setInviting(true)}>Invite member</button>}
      </div>

      {error && <p role="alert" className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="mt-5 overflow-x-auto rounded-lg border border-line bg-white">
        {!members && !error && <p className="p-6 text-sm text-muted">Loading members…</p>}

        {members && (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {members.map((m) => {
                const u = m.userId;
                return (
                  <tr key={m._id}>
                    <td className="px-5 py-3">
                      <p className="font-medium">
                        {u.name}
                        {u._id === user._id && <span className="ml-2 text-xs font-normal text-muted">(you)</span>}
                      </p>
                      <p className="text-xs text-muted">{u.email}</p>
                    </td>
                    <td className="px-5 py-3 capitalize">
                      {u.status === "invited" ? <span className="text-amber-700">Invited</span> : "Active"}
                    </td>
                    <td className="px-5 py-3">
                      {isOwner && m.role !== "owner" ? (
                        <select
                          aria-label={`Role for ${u.name}`} value={m.role} disabled={savingId === m._id}
                          onChange={(e) => changeRole(m._id, e.target.value)} className="input w-auto py-1"
                        >
                          <option value="member">Member</option>
                          <option value="admin">Admin</option>
                        </select>
                      ) : (
                        <span className={`rounded-full px-2 py-0.5 text-xs capitalize ${ROLE_STYLE[m.role]}`}>{m.role}</span>
                      )}
                    </td>
                    <td className="px-5 py-3 whitespace-nowrap text-muted">{new Date(m.createdAt).toLocaleDateString()}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {inviting && (
        <InviteModal
          orgId={organization._id}
          isOwner={isOwner}
          onClose={() => setInviting(false)}
          onInvited={() => { setInviting(false); load(); }}
        />
      )}
    </div>
  );
}
