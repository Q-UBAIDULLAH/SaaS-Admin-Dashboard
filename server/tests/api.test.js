import { describe, it, expect } from "vitest";
import { request, app, registerOwner, invite, inviteAndLogin, createProject, membershipIdOf } from "./helpers.js";

describe("Authentication", () => {
  it("registers, sets a cookie, and never returns passwordHash", async () => {
    const agent = request.agent(app);
    const res = await agent
      .post("/api/auth/register")
      .send({ name: "Sara Khan", email: "Sara@Test.dev", password: "password123", organizationName: "Acme" });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe("sara@test.dev"); // normalized
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
    expect(res.headers["set-cookie"].join(";")).toMatch(/token=.*HttpOnly/i);
  });

  it("returns field-level validation errors", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "A", email: "not-an-email", password: "short", organizationName: "" });
    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
    expect(res.body.fields.password).toBeDefined();
    expect(res.body.fields.name).toBeDefined();
  });

  it("rejects a duplicate email with 409", async () => {
    const owner = await registerOwner();
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Copy Cat", email: owner.email, password: "password123", organizationName: "Other" });
    expect(res.status).toBe(409);
    expect(res.body.fields.email).toBeDefined();
  });

  it("logs in with correct credentials and gives the same error for wrong password and unknown email", async () => {
    const owner = await registerOwner();
    const ok = await request(app).post("/api/auth/login").send({ email: owner.email, password: "password123" });
    expect(ok.status).toBe(200);

    const wrongPass = await request(app).post("/api/auth/login").send({ email: owner.email, password: "nope-nope" });
    const noUser = await request(app).post("/api/auth/login").send({ email: "ghost@test.dev", password: "password123" });
    expect(wrongPass.status).toBe(401);
    expect(noUser.status).toBe(401);
    expect(wrongPass.body.error).toBe(noUser.body.error);
  });

  it("logout clears the session", async () => {
    const owner = await registerOwner();
    expect((await owner.agent.get("/api/me")).status).toBe(200);
    await owner.agent.post("/api/auth/logout");
    expect((await owner.agent.get("/api/me")).status).toBe(401);
  });

  it("rejects unauthenticated requests on every protected endpoint", async () => {
    const endpoints = [
      ["get", "/api/me"],
      ["get", "/api/projects"],
      ["post", "/api/projects"],
      ["patch", "/api/projects/abc"],
      ["delete", "/api/projects/abc"],
      ["get", "/api/dashboard/stats"],
      ["get", "/api/organizations/abc/members"],
      ["post", "/api/organizations/abc/members"],
      ["patch", "/api/members/abc/role"],
    ];
    for (const [method, path] of endpoints) {
      const res = await request(app)[method](path);
      expect(res.status, `${method.toUpperCase()} ${path}`).toBe(401);
    }
  });

  it("rejects a tampered token", async () => {
    const res = await request(app).get("/api/me").set("Cookie", "token=not.a.real.jwt");
    expect(res.status).toBe(401);
  });
});

describe("Roles and permissions", () => {
  it("a Member cannot change roles", async () => {
    const owner = await registerOwner();
    const member = await inviteAndLogin(owner, "member");
    const other = await inviteAndLogin(owner, "member");

    const res = await member.agent.patch(`/api/members/${other.membershipId}/role`).send({ role: "admin" });
    expect(res.status).toBe(403);

    const list = await owner.agent.get(`/api/organizations/${owner.orgId}/members`);
    expect(list.body.members.find((m) => m._id === other.membershipId).role).toBe("member");
  });

  it("a Member cannot promote themselves", async () => {
    const owner = await registerOwner();
    const member = await inviteAndLogin(owner, "member");
    const res = await member.agent.patch(`/api/members/${member.membershipId}/role`).send({ role: "admin" });
    expect(res.status).toBe(403);
  });

  it("an Admin cannot change roles either", async () => {
    const owner = await registerOwner();
    const admin = await inviteAndLogin(owner, "admin");
    const member = await invite(owner, "member");
    const res = await admin.agent.patch(`/api/members/${member.membershipId}/role`).send({ role: "admin" });
    expect(res.status).toBe(403);
  });

  it("the Owner can change a role, but not the owner's own role", async () => {
    const owner = await registerOwner();
    const member = await invite(owner, "member");

    const ok = await owner.agent.patch(`/api/members/${member.membershipId}/role`).send({ role: "admin" });
    expect(ok.status).toBe(200);
    expect(ok.body.member.role).toBe("admin");

    const ownerMembershipId = await membershipIdOf(owner.agent, owner.orgId, "owner");
    const blocked = await owner.agent.patch(`/api/members/${ownerMembershipId}/role`).send({ role: "member" });
    expect(blocked.status).toBe(400);
  });

  it("rejects an invalid role value", async () => {
    const owner = await registerOwner();
    const member = await invite(owner, "member");
    const res = await owner.agent.patch(`/api/members/${member.membershipId}/role`).send({ role: "owner" });
    expect(res.status).toBe(400);
  });

  it("a Member cannot invite; an Admin can invite members but not admins", async () => {
    const owner = await registerOwner();
    const member = await inviteAndLogin(owner, "member");
    const admin = await inviteAndLogin(owner, "admin");
    const path = `/api/organizations/${owner.orgId}/members`;
    const body = (role) => ({ name: "New Person", email: `new-${role}-${Date.now()}@test.dev`, role });

    expect((await member.agent.post(path).send(body("member"))).status).toBe(403);
    expect((await admin.agent.post(path).send(body("admin"))).status).toBe(403);
    expect((await admin.agent.post(path).send(body("member"))).status).toBe(201);
  });

  it("a Member cannot delete projects, even their own", async () => {
    const owner = await registerOwner();
    const member = await inviteAndLogin(owner, "member");
    const project = await createProject(member.agent, "Mine");
    const res = await member.agent.delete(`/api/projects/${project._id}`);
    expect(res.status).toBe(403);
    expect((await owner.agent.get("/api/projects")).body.total).toBe(1);
  });

  it("a Member can edit only their own projects; an Admin can edit any", async () => {
    const owner = await registerOwner();
    const member = await inviteAndLogin(owner, "member");
    const admin = await inviteAndLogin(owner, "admin");
    const ownersProject = await createProject(owner.agent, "Owner project");
    const membersProject = await createProject(member.agent, "Member project");

    expect((await member.agent.patch(`/api/projects/${ownersProject._id}`).send({ name: "Hacked" })).status).toBe(403);
    expect((await member.agent.patch(`/api/projects/${membersProject._id}`).send({ name: "Renamed" })).status).toBe(200);
    expect((await admin.agent.patch(`/api/projects/${ownersProject._id}`).send({ name: "Admin edit" })).status).toBe(200);
  });

  it("Owner and Admin can delete projects", async () => {
    const owner = await registerOwner();
    const admin = await inviteAndLogin(owner, "admin");
    const p1 = await createProject(owner.agent, "One");
    const p2 = await createProject(owner.agent, "Two");
    expect((await owner.agent.delete(`/api/projects/${p1._id}`)).status).toBe(200);
    expect((await admin.agent.delete(`/api/projects/${p2._id}`)).status).toBe(200);
  });
});

describe("Organization isolation", () => {
  it("users cannot read, edit, or delete another organization's projects", async () => {
    const orgA = await registerOwner("Org A");
    const orgB = await registerOwner("Org B");
    const secret = await createProject(orgA.agent, "A secret");

    const list = await orgB.agent.get("/api/projects");
    expect(list.body.total).toBe(0);
    expect(JSON.stringify(list.body)).not.toContain("A secret");

    expect((await orgB.agent.patch(`/api/projects/${secret._id}`).send({ name: "Pwned" })).status).toBe(404);
    expect((await orgB.agent.delete(`/api/projects/${secret._id}`)).status).toBe(404);

    const stillThere = await orgA.agent.get("/api/projects");
    expect(stillThere.body.items[0].name).toBe("A secret");
  });

  it("users cannot read or write another organization's members", async () => {
    const orgA = await registerOwner("Org A");
    const orgB = await registerOwner("Org B");

    expect((await orgB.agent.get(`/api/organizations/${orgA.orgId}/members`)).status).toBe(404);
    const inviteRes = await orgB.agent
      .post(`/api/organizations/${orgA.orgId}/members`)
      .send({ name: "Intruder", email: "intruder@test.dev", role: "member" });
    expect(inviteRes.status).toBe(404);

    const aMemberId = await membershipIdOf(orgA.agent, orgA.orgId, "owner");
    const roleRes = await orgB.agent.patch(`/api/members/${aMemberId}/role`).send({ role: "member" });
    expect(roleRes.status).toBe(404);
  });

  it("ignores an organizationId sent in the request body", async () => {
    const orgA = await registerOwner("Org A");
    const orgB = await registerOwner("Org B");

    const res = await orgB.agent
      .post("/api/projects")
      .send({ name: "Sneaky", organizationId: orgA.orgId, createdBy: orgA.userId });
    expect(res.status).toBe(201);

    expect((await orgA.agent.get("/api/projects")).body.total).toBe(0);
    expect((await orgB.agent.get("/api/projects")).body.total).toBe(1);
  });

  it("dashboard stats only count the caller's organization", async () => {
    const orgA = await registerOwner("Org A");
    const orgB = await registerOwner("Org B");
    await createProject(orgA.agent, "A1");
    await createProject(orgA.agent, "A2");

    const stats = (await orgB.agent.get("/api/dashboard/stats")).body;
    expect(stats.totalProjects).toBe(0);
    expect(stats.totalMembers).toBe(1);
    expect(stats.recentActivity).toHaveLength(0);
  });
});

describe("Projects", () => {
  it("validates input with useful errors", async () => {
    const owner = await registerOwner();
    const res = await owner.agent.post("/api/projects").send({ name: "x", status: "bogus" });
    expect(res.status).toBe(400);
    expect(res.body.fields.name).toBeDefined();
    expect(res.body.fields.status).toBeDefined();
  });

  it("paginates, searches case-insensitively, and filters by status", async () => {
    const owner = await registerOwner();
    for (let i = 1; i <= 12; i++) {
      await createProject(owner.agent, `Project ${String(i).padStart(2, "0")}`, {
        status: i % 4 === 0 ? "completed" : "active",
      });
    }

    const page3 = (await owner.agent.get("/api/projects").query({ limit: 5, page: 3 })).body;
    expect(page3.total).toBe(12);
    expect(page3.pages).toBe(3);
    expect(page3.items).toHaveLength(2);

    const search = (await owner.agent.get("/api/projects").query({ q: "PROJECT 1" })).body;
    expect(search.total).toBe(3); // 10, 11, 12

    const completed = (await owner.agent.get("/api/projects").query({ status: "completed" })).body;
    expect(completed.total).toBe(3); // 4, 8, 12
  });

  it("treats regex characters in search as plain text", async () => {
    const owner = await registerOwner();
    await createProject(owner.agent, "Plain name");
    const res = await owner.agent.get("/api/projects").query({ q: "(" });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
  });

  it("returns 404 for a malformed project id", async () => {
    const owner = await registerOwner();
    const res = await owner.agent.patch("/api/projects/not-an-id").send({ name: "Whatever" });
    expect(res.status).toBe(404);
  });
});

describe("Members and dashboard", () => {
  it("invited users show as invited until their first login", async () => {
    const owner = await registerOwner();
    const inv = await invite(owner, "member");
    const statusOf = async () =>
      (await owner.agent.get(`/api/organizations/${owner.orgId}/members`)).body.members.find((m) => m._id === inv.membershipId)
        .userId.status;

    expect(await statusOf()).toBe("invited");
    await request(app).post("/api/auth/login").send({ email: inv.email, password: inv.tempPassword });
    expect(await statusOf()).toBe("active");
  });

  it("never exposes password hashes in member lists", async () => {
    const owner = await registerOwner();
    await invite(owner, "member");
    const res = await owner.agent.get(`/api/organizations/${owner.orgId}/members`);
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("dashboard totals match the stored records", async () => {
    const owner = await registerOwner();
    await invite(owner, "member");
    await createProject(owner.agent, "Alpha");
    await createProject(owner.agent, "Beta", { status: "on_hold" });
    await createProject(owner.agent, "Gamma", { status: "completed" });

    const stats = (await owner.agent.get("/api/dashboard/stats")).body;
    expect(stats.totalMembers).toBe(2);
    expect(stats.totalProjects).toBe(3);
    expect(stats.activeProjects).toBe(1);
    expect(stats.recentActivity).toHaveLength(4); // 3 project.created + 1 member.invited
    expect(stats.recentActivity[0].actorId.name).toBe("Owner Person");
  });

  it("totals update after deleting a project", async () => {
    const owner = await registerOwner();
    const p = await createProject(owner.agent, "Temp");
    await owner.agent.delete(`/api/projects/${p._id}`);
    const stats = (await owner.agent.get("/api/dashboard/stats")).body;
    expect(stats.totalProjects).toBe(0);
    expect(stats.activeProjects).toBe(0);
  });
});
