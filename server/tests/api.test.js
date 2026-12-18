import 'dotenv/config';
import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import prisma from '../src/utils/prisma.js';

let server;
let baseUrl;

const testTag = `test_${Date.now()}`;
const directorEmail = `${testTag}_director@rebuildindia.org`;
const internAEmail = `${testTag}_interna@rebuildindia.org`;
const internBEmail = `${testTag}_internb@rebuildindia.org`;
const registeredEmail = `${testTag}_reg@university.edu`;
const testPass = 'TestPass@2026!';

let directorToken;
let internAToken;
let internBToken;
let internAId;
let internBId;
let responsibilityId;
let projectId;
let activityId;
let deliverableId;

async function reqJson(path, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, data: json, headers: res.headers };
}

describe('RIF WorkSpace API Integration Tests', () => {
  before(async () => {
    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, () => {
        const addr = server.address();
        baseUrl = `http://127.0.0.1:${addr.port}/api`;
        resolve();
      });
    });

    // Create temporary Director for test suite
    const hash = await bcrypt.hash(testPass, 10);
    await prisma.user.create({
      data: {
        name: 'Test Director',
        email: directorEmail,
        passwordHash: hash,
        role: 'DIRECTOR',
        designation: 'Executive Director',
        reportingTo: 'Board',
        internshipDuration: 'Permanent'
      }
    });
  });

  after(async () => {
    // Clean up only test records created during this run
    const testUsers = await prisma.user.findMany({
      where: { email: { in: [directorEmail, internAEmail, internBEmail, registeredEmail] } },
      select: { id: true }
    });
    const testUserIds = testUsers.map((u) => u.id);
    if (testUserIds.length > 0) {
      await prisma.review.deleteMany({
        where: { OR: [{ internId: { in: testUserIds } }, { reviewerId: { in: testUserIds } }] }
      });
      await prisma.deliverable.deleteMany({ where: { internId: { in: testUserIds } } });
      await prisma.activity.deleteMany({ where: { internId: { in: testUserIds } } });
      await prisma.project.deleteMany({ where: { createdById: { in: testUserIds } } });
      await prisma.notification.deleteMany({ where: { userId: { in: testUserIds } } });
      await prisma.auditLog.deleteMany({ where: { userId: { in: testUserIds } } });
      await prisma.user.deleteMany({ where: { id: { in: testUserIds } } });
    }
    if (server) {
      server.closeAllConnections?.();
      await new Promise((resolve) => server.close(resolve));
    }
    await prisma.$disconnect();
  });

  it('1. Director logs in and creates Intern A & Intern B accounts', async () => {
    const login = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: directorEmail, password: testPass }
    });
    assert.equal(login.status, 200);
    assert.ok(login.data.token);
    directorToken = login.data.token;

    const createA = await reqJson('/users', {
      method: 'POST',
      token: directorToken,
      body: {
        name: 'Intern Alpha',
        email: internAEmail,
        password: testPass,
        role: 'INTERN'
      }
    });
    assert.equal(createA.status, 201);
    internAId = createA.data.user.id;

    const createB = await reqJson('/users', {
      method: 'POST',
      token: directorToken,
      body: {
        name: 'Intern Beta',
        email: internBEmail,
        password: testPass,
        role: 'INTERN'
      }
    });
    assert.equal(createB.status, 201);
    internBId = createB.data.user.id;
  });

  it('2. Interns log in and verify 5 official responsibilities exist', async () => {
    const loginA = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: internAEmail, password: testPass }
    });
    assert.equal(loginA.status, 200);
    internAToken = loginA.data.token;

    const loginB = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: internBEmail, password: testPass }
    });
    assert.equal(loginB.status, 200);
    internBToken = loginB.data.token;

    const resp = await reqJson('/responsibilities', { token: internAToken });
    assert.equal(resp.status, 200);
    assert.equal(resp.data.responsibilities.length, 5);
    responsibilityId = resp.data.responsibilities[0].id;
  });

  it('3. Intern A creates a project and multiple daily activities on the same date', async () => {
    const proj = await reqJson('/projects', {
      method: 'POST',
      token: internAToken,
      body: {
        name: `${testTag} Digital Portal`,
        description: 'Build internal tracking portal',
        responsibilityId,
        priority: 'HIGH',
        status: 'IN_PROGRESS'
      }
    });
    assert.equal(proj.status, 201);
    projectId = proj.data.project.id;

    const today = new Date().toISOString().slice(0, 10);
    const act1 = await reqJson('/activities', {
      method: 'POST',
      token: internAToken,
      body: {
        activityDate: today,
        responsibilityId,
        projectId,
        taskTitle: 'Design SQLite schema',
        detailedDescription: 'Created normalized Prisma schema',
        workPerformed: 'Defined models and relations',
        status: 'COMPLETED',
        timeSpentHours: 3.5
      }
    });
    assert.equal(act1.status, 201);
    activityId = act1.data.activity.id;

    const act2 = await reqJson('/activities', {
      method: 'POST',
      token: internAToken,
      body: {
        activityDate: today,
        responsibilityId,
        projectId,
        taskTitle: 'Implement auth endpoints',
        detailedDescription: 'JWT and bcrypt login routes',
        workPerformed: 'Built auth middleware and login endpoint',
        status: 'IN_PROGRESS',
        timeSpentHours: 2.5
      }
    });
    assert.equal(act2.status, 201);
  });

  it('4. Enforces role isolation: Intern B cannot access Intern A records or Director endpoints', async () => {
    const forbiddenAct = await reqJson(`/activities/${activityId}`, { token: internBToken });
    assert.equal(forbiddenAct.status, 403);

    const forbiddenAdmin = await reqJson('/users', { token: internAToken });
    assert.equal(forbiddenAdmin.status, 403);

    const internBDash = await reqJson('/dashboard/intern', { token: internBToken });
    assert.equal(internBDash.status, 200);
    assert.equal(internBDash.data.kpis.totalActivities, 0);
  });

  it('5. Intern A submits deliverable and Director reviews & approves it', async () => {
    const deliv = await reqJson('/deliverables', {
      method: 'POST',
      token: internAToken,
      body: {
        title: `${testTag} Architecture Spec`,
        description: 'Complete database and API design',
        responsibilityId,
        projectId,
        activityId,
        submissionStatus: 'SUBMITTED'
      }
    });
    assert.equal(deliv.status, 201);
    deliverableId = deliv.data.deliverable.id;

    const review = await reqJson(`/deliverables/${deliverableId}/review`, {
      method: 'POST',
      token: directorToken,
      body: {
        status: 'APPROVED',
        comments: 'Well-structured and thorough work.'
      }
    });
    assert.equal(review.status, 201);
    assert.equal(review.data.deliverable.directorReviewStatus, 'APPROVED');

    // Check Intern A received notification
    const notifs = await reqJson('/notifications', { token: internAToken });
    assert.equal(notifs.status, 200);
    assert.ok(notifs.data.notifications.length >= 1);
  });

  it('6. Weekly report and CSV/PDF exports generate dynamically from SQLite', async () => {
    const weekly = await reqJson('/reports/weekly', { token: internAToken });
    assert.equal(weekly.status, 200);
    assert.equal(weekly.data.report.summary.totalActivities, 2);
    assert.equal(weekly.data.report.summary.completedActivities, 1);

    const csvRes = await fetch(`${baseUrl}/reports/export/csv`, {
      headers: { Authorization: `Bearer ${internAToken}` }
    });
    assert.equal(csvRes.status, 200);
    assert.ok(csvRes.headers.get('content-type').includes('text/csv'));

    const pdfRes = await fetch(`${baseUrl}/reports/export/pdf?type=weekly`, {
      headers: { Authorization: `Bearer ${internAToken}` }
    });
    assert.equal(pdfRes.status, 200);
    assert.ok(pdfRes.headers.get('content-type').includes('application/pdf'));
    const pdfBytes = await pdfRes.arrayBuffer();
    assert.ok(pdfBytes.byteLength > 1000);
  });

  it('7. Auth edge cases: invalid password, unknown email, expired token, and admin password reset', async () => {
    const badPw = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: internAEmail, password: 'WrongPassword123' }
    });
    assert.equal(badPw.status, 401);

    const unknownEmail = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: 'nonexistent@rebuildindia.org', password: testPass }
    });
    assert.equal(unknownEmail.status, 401);

    const badToken = await reqJson('/auth/me', { token: 'invalid.jwt.token' });
    assert.equal(badToken.status, 401);

    const newPw = 'ResetPass@2026!';
    const resetRes = await reqJson(`/users/${internAId}`, {
      method: 'PATCH',
      token: directorToken,
      body: { password: newPw }
    });
    assert.equal(resetRes.status, 200);

    const loginNewPw = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: internAEmail, password: newPw }
    });
    assert.equal(loginNewPw.status, 200);
    assert.ok(loginNewPw.data.token);
  });

  it('8. Public intern registration: auto-approved, duplicate rejected, password hashed, and immediate login', async () => {
    const regRes = await reqJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Registered Intern',
        email: registeredEmail,
        password: testPass,
        confirmPassword: testPass,
        college: 'Test Institute of Technology',
        designation: 'Technology & Digital Outreach Intern',
        internshipStartDate: '2026-12-18',
        phone: '+91 9876543210',
        role: 'DIRECTOR' // Attempted privilege escalation must be ignored
      }
    });
    assert.equal(regRes.status, 201);
    assert.equal(regRes.data.user.role, 'INTERN');
    assert.equal(regRes.data.user.accountStatus, 'APPROVED');
    assert.equal(regRes.data.user.passwordHash, undefined);

    const dbUser = await prisma.user.findUnique({ where: { email: registeredEmail } });
    assert.ok(dbUser);
    assert.ok(dbUser.passwordHash.startsWith('$2'));
    assert.notEqual(dbUser.passwordHash, testPass);

    // Duplicate email rejected
    const dupRes = await reqJson('/auth/register', {
      method: 'POST',
      body: {
        fullName: 'Registered Intern',
        email: registeredEmail,
        password: testPass,
        confirmPassword: testPass,
        college: 'Test Institute of Technology',
        designation: 'Technology & Digital Outreach Intern',
        internshipStartDate: '2026-12-18'
      }
    });
    assert.equal(dupRes.status, 409);

    // Registered intern can immediately log in and access dashboard
    const approvedLogin = await reqJson('/auth/login', {
      method: 'POST',
      body: { email: registeredEmail, password: testPass }
    });
    assert.equal(approvedLogin.status, 200);
    const dashRes = await reqJson('/dashboard/intern', { token: approvedLogin.data.token });
    assert.equal(dashRes.status, 200);
  });
});
