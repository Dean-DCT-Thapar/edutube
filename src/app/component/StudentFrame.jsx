'use client'
import AppShell from './shell/AppShell';
import { useLook } from './LookProvider';
import LegacyStudentFrame from '@/legacy/layout/LegacyStudentFrame';

/**
 * The frame of the student pages: the redesign's AppShell, or in the old look (src/utils/look.js)
 * the old top bar and sidebar (src/legacy/layout/LegacyStudentFrame.jsx).
 *
 * - `name`, `fill`, `legacy`: as AppShell's (`legacy={false}`: the page has its redesign).
 * - `oldFrame` ('column', 'clipRow', 'clip' or 'block') and `footer`: the page's frame in the old look,
 *   as it was before the redesign. The redesign ignores them.
 */
export default function StudentFrame({ children, name, fill, legacy, oldFrame, footer }) {
    if (useLook() !== 'new') {
        return (
            <LegacyStudentFrame name={name} fill={fill} frame={oldFrame} footer={footer}>
                {children}
            </LegacyStudentFrame>
        );
    }
    return (
        <AppShell name={name} fill={fill} legacy={legacy}>
            {children}
        </AppShell>
    );
}
