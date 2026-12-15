'use client'
import { useEffect } from 'react';
import SystemFrame, { SystemMessage } from './component/shell/SystemFrame';

// A page that throws while rendering shows this, in the shell, instead of Next's blank
// "Application error". (An error in the root layout itself still gets Next's own screen.)
export default function ErrorPage({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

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
