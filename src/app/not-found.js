import SystemFrame, { SystemMessage } from './component/shell/SystemFrame';
import { LegacySystemMessage } from '@/legacy/system/LegacySystemPage';
import { resolveLook } from '@/utils/look';

export const metadata = {
  title: 'Page not found · Thapar EduTube',
};

// Any address with no page, and notFound() from a page (e.g. a course that doesn't exist).
export default function NotFound() {
  // The old look: the same message without the app shell (src/utils/look.js).
  if (resolveLook(process.env) !== 'new') {
    return (
      <LegacySystemMessage title="Page not found">
        This page doesn&apos;t exist or has moved. Check the address, or carry on from here.
      </LegacySystemMessage>
    );
  }
  return (
    <SystemFrame>
      <SystemMessage title="Page not found">
        This page doesn&apos;t exist or has moved. Check the address, or carry on from here.
      </SystemMessage>
    </SystemFrame>
  );
}
