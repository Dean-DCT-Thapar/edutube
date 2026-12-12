'use client'
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { currentPath, loginHref, redirectToLogin } from '@/utils/loginRedirect';

// A link to /login that comes back to the page the visitor is on when they click it.
const SignInLink = ({ className, title, onClick, children }) => {
  const router = useRouter();

  const handleClick = (event) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return; // New tab/window: the browser uses href.
    }
    // The query string can change without a re-render (switching lectures), so read it now.
    event.preventDefault();
    redirectToLogin(router);
  };

  return (
    <Link href={loginHref(currentPath())} className={className} title={title} onClick={handleClick}>
      {children}
    </Link>
  );
};

export default SignInLink;
