// End-to-end check for two sign-in bugs, against a running app (frontend + backend + seed data):
//   F1: after the 24h adminToken expires, the refresh must give the admin adminToken back,
//       so the admin API keeps working.
//   F7: the signed-in pages are guarded on the server: no session -> /login?next=<page>,
//       wrong role -> that role's landing page.
//
//   BASE_URL=http://127.0.0.1:3000 ADMIN_EMAIL=... STUDENT_EMAIL=... TEACHER_EMAIL=... PASSWORD=... \
//   [HOST=public.name:port] [PROTO=https] node test/e2e/session-guard.mjs
//
// HOST and PROTO are for a stack behind a proxy: they become the Host and X-Forwarded-Proto
// headers, and redirects must stay on that host. Plain HTTP requests, no browser.
// Not part of `npm test` (that runs unit tests only). Exits 1 if any check fails.
import http from 'node:http';
import https from 'node:https';

const env = (name, fallback) => {
    const value = process.env[name] ?? fallback;
    if (value === undefined) throw new Error(`${name} is not set`);
    return value;
};
const BASE = new URL(env('BASE_URL'));
const HOST = env('HOST', BASE.host);
const PROTO = env('PROTO', BASE.protocol.replace(':', ''));
const PASSWORD = env('PASSWORD');
const USERS = { admin: env('ADMIN_EMAIL'), student: env('STUDENT_EMAIL'), teacher: env('TEACHER_EMAIL') };

/** One request, no redirect following. Resolves to { status, location, cookies, body }. */
function request(method, path, { cookies = {}, json } = {}) {
    const body = json === undefined ? null : JSON.stringify(json);
    const headers = { Host: HOST, 'X-Forwarded-Proto': PROTO, Accept: 'text/html,application/json' };
    const cookie = Object.entries(cookies).filter(([, v]) => v).map(([k, v]) => `${k}=${v}`).join('; ');
    if (cookie) headers.Cookie = cookie;
    if (body) Object.assign(headers, { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) });
    const lib = BASE.protocol === 'https:' ? https : http;
    return new Promise((resolve, reject) => {
        const req = lib.request(new URL(path, BASE), { method, headers, rejectUnauthorized: false }, (res) => {
            let text = '';
            res.setEncoding('utf8');
            res.on('data', (chunk) => { text += chunk; });
            res.on('end', () => {
                const set = {};
                for (const line of res.headers['set-cookie'] || []) {
                    const [pair] = line.split(';');
                    const i = pair.indexOf('=');
                    set[pair.slice(0, i)] = pair.slice(i + 1);
                }
                resolve({ status: res.statusCode, location: res.headers.location || null, cookies: set, body: text });
            });
        });
        req.on('error', reject);
        if (body) req.write(body);
        req.end();
    });
}

/** Where a redirect goes, as path + query, after checking it stays on HOST. */
function redirectTarget(res) {
    if (![302, 303, 307, 308].includes(res.status) || !res.location) return `(no redirect: ${res.status})`;
    const url = new URL(res.location, `${PROTO}://${HOST}`);
    if (url.host !== HOST) return `(off-site: ${res.location})`;
    return url.pathname + url.search;
}

async function login(role) {
    const res = await request('POST', '/api/login', { json: { email: USERS[role], password: PASSWORD } });
    if (res.status !== 200) throw new Error(`${role} login: ${res.status} ${res.body.slice(0, 200)}`);
    return res.cookies;
}

const results = [];
function check(name, actual, expected) {
    const ok = actual === expected;
    results.push(ok);
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}\n      got ${JSON.stringify(actual)}${ok ? '' : `, want ${JSON.stringify(expected)}`}`);
}

// F1: the admin's adminToken has expired (the browser no longer sends it); the refresh token is left.
{
    const { refreshToken } = await login('admin');
    const refreshed = await request('POST', '/api/refresh-token', { cookies: { refreshToken } });
    check('F1 refresh after adminToken expiry: status', refreshed.status, 200);
    const name = Object.keys(refreshed.cookies).find((k) => refreshed.cookies[k] && k !== 'refreshToken') || null;
    check('F1 refresh after adminToken expiry: cookie set', name, 'adminToken');
    const users = await request('GET', '/api/admin/users', { cookies: { ...refreshed.cookies, refreshToken } });
    check('F1 GET /api/admin/users with the refreshed cookies', users.status, 200);

    const page = await request('GET', '/admin-dashboard/users', { cookies: { refreshToken } });
    check('F1 open /admin-dashboard/users with only the refresh token: status', page.status, 200);
    check('F1 ... and the page response sets adminToken', Boolean(page.cookies.adminToken), true);
}

// F7: who gets the admin pages.
{
    const guest = await request('GET', '/admin-dashboard/users');
    check('F7 guest on /admin-dashboard/users', redirectTarget(guest), '/login?next=%2Fadmin-dashboard%2Fusers');
    for (const [role, home] of [['student', '/dashboard'], ['teacher', '/teacher-dashboard']]) {
        const res = await request('GET', '/admin-dashboard/users', { cookies: await login(role) });
        check(`F7 ${role} on /admin-dashboard/users`, redirectTarget(res), home);
    }
    const admin = await request('GET', '/admin-dashboard/users', { cookies: await login('admin') });
    check('F7 admin on /admin-dashboard/users: status', admin.status, 200);

    check('guest on /dashboard', redirectTarget(await request('GET', '/dashboard')), '/login?next=%2Fdashboard');
    const student = await login('student');
    check('student on /dashboard: status', (await request('GET', '/dashboard', { cookies: student })).status, 200);
    check('guest on /browse (public) is not guarded: status', (await request('GET', '/browse')).status, 200);
}

const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
