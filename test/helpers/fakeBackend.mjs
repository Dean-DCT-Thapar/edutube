// A stand-in for the backend's auth endpoints, enough for the refresh route and the page guard.
// Access tokens look like JWTs (the role is in the payload) but are only valid if this server
// issued them. Refresh cookies are `refresh-<role>`; `refresh-revoked` is refused.
// `extra(req, body, res)` may answer other requests: return [status, json] or undefined (`res` only to
// add headers).
// `port`: listen there (default: any free port).
import { createServer } from 'node:http';

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');

export function fakeJwt(role, id = 1) {
    return `${b64url({ alg: 'HS256', typ: 'JWT' })}.${b64url({ id, name: `${role} user`, role })}.sig-${Math.random().toString(36).slice(2)}`;
}

export async function startFakeBackend({ extra, port = 0 } = {}) {
    const issued = new Map(); // token -> role
    const calls = [];

    const issue = (role) => {
        const token = fakeJwt(role);
        issued.set(token, role);
        return token;
    };

    const server = createServer((req, res) => {
        calls.push(`${req.method} ${req.url}`);
        const send = (status, body) => {
            res.writeHead(status, { 'Content-Type': 'application/json' });
            res.end(status === 204 ? undefined : JSON.stringify(body));
        };
        const chunks = [];
        req.on('data', (chunk) => chunks.push(chunk));
        req.on('end', () => {
            const raw = Buffer.concat(chunks).toString();
            const answer = extra?.(req, raw ? JSON.parse(raw) : undefined, res);
            if (answer) return send(...answer);
            if (req.method === 'POST' && req.url === '/api/auth/refresh-token') {
                const cookie = /(?:^|;\s*)refreshToken=([^;]*)/.exec(req.headers.cookie || '')?.[1];
                if (!cookie) return send(401, { message: 'Refresh token not found' });
                const role = cookie.replace(/^refresh-/, '');
                if (!['student', 'teacher', 'admin'].includes(role)) return send(401, { message: 'Refresh token revoked' });
                return send(200, { accessToken: issue(role) });
            }
            if (req.method === 'GET' && req.url === '/verify-auth') {
                const token = (req.headers.authorization || '').replace(/^Bearer /, '');
                if (!token) return send(401, { message: 'token not found' });
                const role = issued.get(token);
                if (!role) return send(403, { message: 'token expired' });
                return send(200, { message: 'token is valid', role, actualRole: role });
            }
            return send(404, { message: 'not here' });
        });
    });

    await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
    const url = `http://127.0.0.1:${server.address().port}`;
    return {
        url,
        calls,
        issue,
        isIssued: (token) => issued.has(token),
        close: () => new Promise((resolve) => {
            server.close(resolve);
            server.closeAllConnections();
        }),
    };
}
