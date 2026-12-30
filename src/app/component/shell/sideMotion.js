// The sidebar's open/close motion on wide screens.
//
// The page (.a-main) takes its new width once, at the start, and then slides as one layer over the
// sidebar, so nothing in it is laid out again on the way. The sidebar's own parts (row heights,
// icons, labels) move with CSS transitions in shell.css, over the same time (--side-ms, --side-ease).
// The search box and the logo sit in the sliding layer but end up elsewhere in it, so they get an
// offset of their own: seen on screen they glide straight from their old place to the new one.

/**
 * How far to shift things (translateX, px) so they start where they were and end where they belong.
 * All values are the left edges on screen: `before` the toggle and `after` it, without any shift.
 * `logo.base` is where the moving logo stands in the page after the toggle; it can differ from
 * `logo.after`, because the expanded sidebar has a logo of its own to hand over to.
 */
export function sideShifts({ main, search, logo }) {
    const page = main.before - main.after;
    return {
        main: [page, 0],
        // The page's own shift already moves its children, so it is taken off theirs.
        search: search ? [search.before - search.after - page, 0] : null,
        logo: logo ? [logo.before - logo.base - page, logo.after - logo.base] : null,
    };
}

/** A CSS time in milliseconds. The build rewrites "240ms" to ".24s", so both units are read. */
export function cssMs(value) {
    const n = Number.parseFloat(value);
    if (!Number.isFinite(n)) return 0;
    return /ms\s*$/.test(value) ? n : n * 1000;
}

const left = (el) => el.getBoundingClientRect().left;

/** Runs `apply` (which switches the sidebar to 'rail' or 'full') and animates the change. */
export function moveSide(shell, side, apply) {
    const main = shell?.querySelector(':scope > .a-main');
    if (!main?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        apply();
        return;
    }
    const search = main.querySelector('.a-search');
    const pageLogo = main.querySelector('.a-top-logo');
    const sideLogo = shell.querySelector(':scope > .a-side .a-side-logo');
    // Toggled again on the way: start from where things are now. The page's logo is the moving one.
    const running = shell.sideMotion;
    const logoNow = running || side === 'full' ? pageLogo : sideLogo;
    const before = { main: left(main), search: search && left(search), logo: left(logoNow) };

    running?.forEach((animation) => animation.cancel());
    apply();
    shell.dataset.moving = side;

    const shifts = sideShifts({
        main: { before: before.main, after: left(main) },
        search: search && { before: before.search, after: left(search) },
        logo: { before: before.logo, base: left(pageLogo), after: left(side === 'full' ? sideLogo : pageLogo) },
    });
    const style = getComputedStyle(shell);
    const timing = {
        duration: cssMs(style.getPropertyValue('--side-ms')),
        easing: style.getPropertyValue('--side-ease').trim() || 'ease',
    };
    const slide = (el, [from, to]) =>
        el.animate([{ transform: `translateX(${from}px)` }, { transform: `translateX(${to}px)` }], timing);
    const animations = [slide(main, shifts.main), slide(pageLogo, shifts.logo)];
    if (shifts.search) animations.push(slide(search, shifts.search));
    shell.sideMotion = animations;

    animations[0].onfinish = () => {
        delete shell.dataset.moving;
        delete shell.sideMotion;
    };
}
