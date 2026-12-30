'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { pageView } from '@/lib/analytics';

export default function ConsoleSuppressionWrapper({ children }) {
  // Console suppression is handled by the inline script in layout.js.

  // Every page is under this wrapper, so page views are recorded here.
  const pathname = usePathname();
  useEffect(() => {
    pageView(pathname);
  }, [pathname]);

  return children;
}
