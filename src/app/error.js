'use client'
import { useEffect } from 'react';
import SystemFrame, { SystemMessage } from './component/shell/SystemFrame';
import { useLook } from './component/LookProvider';
import { LEGACY_PRIMARY_BUTTON, LegacySystemMessage } from '@/legacy/system/LegacySystemPage';

// A page that throws while rendering shows this, in the shell, instead of Next's blank
// "Application error". (An error in the root layout itself still gets Next's own screen.)
export default function ErrorPage({ error, reset }) {
  const look = useLook();
  useEffect(() => {
    console.error(error);
  }, [error]);

  // The old look: the same message without the app shell (src/utils/look.js).
  if (look !== 'new') {
    return (
      <LegacySystemMessage
        title="Something went wrong"
        action={
          <button type="button" onClick={() => reset()} className={LEGACY_PRIMARY_BUTTON}>
            Try again
          </button>
        }
      >
        This page ran into a problem. Try again, and if it keeps happening, come back a little later.
      </LegacySystemMessage>
    );
  }

  return (
    <SystemFrame>
      <SystemMessage
        title="Something went wrong"
        action={
          <button type="button" onClick={() => reset()} className="a-btn a-btn-primary">
            Try again
          </button>
        }
      >
        This page ran into a problem. Try again, and if it keeps happening, come back a little later.
      </SystemMessage>
    </SystemFrame>
  );
}
