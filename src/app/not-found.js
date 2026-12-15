import SystemFrame, { SystemMessage } from './component/shell/SystemFrame';

export const metadata = {
  title: 'Page not found · Thapar EduTube',
};

// Any address with no page, and notFound() from a page (e.g. a course that doesn't exist).
export default function NotFound() {
  return (
    <SystemFrame>
      <SystemMessage title="Page not found">
        This page doesn&apos;t exist or has moved. Check the address, or carry on from here.
      </SystemMessage>
    </SystemFrame>
  );
}
