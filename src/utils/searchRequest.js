// The search request Browse sends, shared by /api/advanced-search (signed in) and /api/search
// (anyone): both reach the backend's same search, which takes this body.
const SEARCH_KEYS = ['query', 'type', 'page', 'limit', 'filters', 'sortBy', 'sortOrder'];

/** Only the fields the backend's search reads, so the proxy forwards nothing else. */
export function searchBody(body) {
    const out = {};
    if (!body || typeof body !== 'object') return out;
    for (const key of SEARCH_KEYS) {
        if (body[key] !== undefined) out[key] = body[key];
    }
    return out;
}

/** True when the signed-in search refused because there's no session: use the public one. */
export function needsPublicSearch(error) {
    const status = error?.status ?? error?.response?.status;
    return status === 401 || status === 403;
}

/** Search results as a guest may see them: teachers without their email. */
export function withoutEmails(results) {
    const teachers = (results.teachers ?? []).map(({ email, ...teacher }) => teacher);
    return { ...results, teachers };
}
