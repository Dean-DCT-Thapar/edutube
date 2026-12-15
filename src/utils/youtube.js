// The 11-character video id from any usual YouTube link, or null.
//
// Handles watch?v= (with other query parameters before or after it, e.g. &t=30 or &si=),
// youtu.be/<id>, /embed/, /shorts/, /live/ and /v/, on www., m. and music. hosts and
// youtube-nocookie.com. A bare id is accepted as-is.
const ID = /^[A-Za-z0-9_-]{11}$/;
const PATH_KINDS = new Set(['embed', 'shorts', 'live', 'v', 'e']);

export function youtubeVideoId(link) {
    if (typeof link !== 'string') return null;
    const text = link.trim();
    if (ID.test(text)) return text;

    let url;
    try {
        url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        return null;
    }
    const host = url.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
    const parts = url.pathname.split('/').filter(Boolean);

    let id = null;
    if (host === 'youtu.be') {
        id = parts[0];
    } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
        if (parts[0] === 'watch') id = url.searchParams.get('v');
        else if (PATH_KINDS.has(parts[0])) id = parts[1];
    }
    return id && ID.test(id) ? id : null;
}
