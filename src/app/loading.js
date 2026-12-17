import SystemFrame from './component/shell/SystemFrame';
import { LegacyLoading } from '@/legacy/system/LegacySystemPage';
import { resolveLook } from '@/utils/look';

// While the next page's server part loads: the shell, and placeholder blocks in the content.
export default function Loading() {
  // The old look: the old pages' spinner, without the app shell (src/utils/look.js).
  if (resolveLook(process.env) !== 'new') return <LegacyLoading />;
  return (
    <SystemFrame>
      <div aria-busy="true" aria-live="polite" className="animate-pulse py-4">
        <span className="sr-only">Loading…</span>
        <div className="h-7 w-2/3 max-w-sm rounded-[var(--r-control)] bg-surface" />
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <div className="aspect-video rounded-[var(--r-media)] bg-surface" />
              <div className="mt-3 h-4 w-4/5 rounded-[var(--r-badge)] bg-surface" />
              <div className="mt-2 h-3 w-1/2 rounded-[var(--r-badge)] bg-surface" />
            </div>
          ))}
        </div>
      </div>
    </SystemFrame>
  );
}
