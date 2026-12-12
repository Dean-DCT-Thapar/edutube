import frontendApi from './frontendApiClient';

let inFlight = null;

/**
 * frontendApi.verifyAuth(), shared by everything that mounts together (TopBar, SideBar and
 * the page), so a page load makes one request. When it fails because there is no session,
 * the error is marked so isSignedOutError() can recognise it.
 */
export function verifyAuthOnce() {
    if (!inFlight) {
        inFlight = frontendApi.verifyAuth()
            .catch((error) => {
                if (error?.status === 401) error.signedOut = true;
                throw error;
            })
            .finally(() => {
                // Let every caller in this render pass share it, then ask afresh next time.
                setTimeout(() => { inFlight = null; }, 0);
            });
    }
    return inFlight;
}

/**
 * True only when verifyAuthOnce() found no session. Use it to decide on redirectToLogin:
 * a 401 from some other call while verify-auth passes must not go to /login, because
 * /login sees a session and sends the user straight back (a redirect loop).
 */
export function isSignedOutError(error) {
    return error?.signedOut === true;
}
