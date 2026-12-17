'use client'
import Footer from '@/app/component/Footer';
import LegacySideBar from './LegacySideBar';
import LegacyTopBar from './LegacyTopBar';

// The student pages' frame from before the redesign (edutube b84a351): the old top bar, the old
// sidebar and, on a page's main view, the footer. component/StudentFrame.jsx picks it or the
// redesign's AppShell. The page's own content div (the old <main>'s classes) goes inside <main>.
// Goes away when the redesign ships.

// The old pages had these frames; `frame` names the one the page had (pure, tested).
const FRAMES = {
    // Profile, teachers, watch history, confirm password, lecture loading/error.
    column: {
        outer: 'min-h-screen flex flex-col bg-gray-50',
        row: 'flex flex-1',
        main: 'flex-1 flex flex-col min-w-0',
    },
    // A teacher's page: the same, but its row clips sideways overflow.
    clipRow: {
        outer: 'min-h-screen flex flex-col bg-gray-50',
        row: 'flex flex-1 overflow-x-hidden',
        main: 'flex-1 flex flex-col min-w-0',
    },
    // Dashboard.
    clip: {
        outer: 'min-h-screen flex flex-col bg-gray-50 overflow-x-hidden',
        row: 'flex flex-1 min-w-0',
        main: 'flex-1 min-w-0',
    },
    // Browse and course overview.
    block: {
        outer: 'min-h-screen bg-gray-50 overflow-x-hidden',
        row: 'flex min-w-0',
        main: 'flex-1 min-w-0 overflow-x-hidden',
    },
    // The lecture page: exactly the screen's height, the content scrolls inside itself.
    fill: {
        outer: 'h-screen flex flex-col bg-gray-50',
        row: 'flex flex-1 min-h-0',
        main: 'flex-1 flex flex-col min-h-0 min-w-0',
    },
};

/** The classes of the old frame `frame` ('column' unless named; `fill` wins). */
export function legacyFrameClasses(frame, fill = false) {
    if (fill) return FRAMES.fill;
    return FRAMES[frame] ?? FRAMES.column;
}

export default function LegacyStudentFrame({ children, name, fill = false, frame, footer = false }) {
    const classes = legacyFrameClasses(frame, fill);
    return (
        <div className={classes.outer}>
            <LegacyTopBar name={name} />
            <div className={classes.row}>
                <LegacySideBar />
                <main className={classes.main}>
                    {children}
                    {footer && <Footer />}
                </main>
            </div>
        </div>
    );
}
