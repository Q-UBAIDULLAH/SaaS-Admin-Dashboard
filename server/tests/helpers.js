import request from "supertest";
import app from "../src/expressApp.js";

let counter = 0;
const uniq = (p) => `${p}${Date.now()}${counter++}`;

function must(res, status, label) {
  if (res.status !== status) throw new Error(`${label} failed: ${res.status} ${JSON.stringify(res.body)}`);
  return res;
}

// Registers a new organization; returns an agent that keeps the auth cookie.
export async function registerOwner(organizationName = "Acme") {
  const agent = request.agent(app);
  const email = `${uniq("owner")}@test.dev`;
  must(
    await agent.post("/api/auth/register").send({ name: "Owner Person", email, password: "password123", organizationName }),
    201,
    "register"
  );
  const me = (await agent.get("/api/me")).body;
  return { agent, email, orgId: me.organization._id, userId: me.user._id };
}

// Owner invites someone; returns the raw invite response (no login yet).
export async function invite(owner, role = "member") {
  const email = `${uniq(role)}@test.dev`;
  const res = must(
    await owner.agent.post(`/api/organizations/${owner.orgId}/members`).send({ name: `${role} Person`, email, role }),
    201,
    "invite"
  );
  return { email, tempPassword: res.body.tempPassword, membershipId: res.body.member._id };
}

export async function inviteAndLogin(owner, role = "member") {
  const inv = await invite(owner, role);
  const agent = request.agent(app);
  must(await agent.post("/api/auth/login").send({ email: inv.email, password: inv.tempPassword }), 200, "login");
  return { agent, ...inv };
}

export async function createProject(agent, name = "Test project", extra = {}) {
  const res = must(await agent.post("/api/projects").send({ name, ...extra }), 201, "createProject");
  return res.body.project;
}

export async function membershipIdOf(agent, orgId, role) {
  const res = await agent.get(`/api/organizations/${orgId}/members`);
  return res.body.members.find((m) => m.role === role)._id;
}

export { request, app };
