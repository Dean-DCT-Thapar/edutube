// The new-password rule the app states everywhere: at least 6 characters (admin Settings, the
// user and bulk-import forms say the same).
export const MIN_PASSWORD_LENGTH = 6;

export function isLongEnoughPassword(password) {
    return typeof password === 'string' && password.length >= MIN_PASSWORD_LENGTH;
}
