// Which look the site shows: the redesign ('new') or the look from before it ('old').
// Read on the server at request time from EDUTUBE_REDESIGN, so one image serves either look and
// the deploy decides. Only "on" turns the redesign on; unset or anything else is the old look, so
// a forgotten variable never ships the redesign.
// Pure, tested in test/look.test.mjs. Goes away with src/legacy/ once the redesign ships.

export const LOOK_ENV = 'EDUTUBE_REDESIGN';

/** 'new' when env.EDUTUBE_REDESIGN is "on" (any case, spaces ignored), else 'old'. */
export function resolveLook(env) {
    const value = env?.[LOOK_ENV];
    return typeof value === 'string' && value.trim().toLowerCase() === 'on' ? 'new' : 'old';
}
