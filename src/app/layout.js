import "@fontsource-variable/inter";
import "./globals.css";
import { connection } from 'next/server';
import { BOOT_SCRIPT } from './component/shell/state';
import { Toaster } from 'react-hot-toast';
import ConsoleSuppressionWrapper from './providers';
import LookProvider from './component/LookProvider';
import { resolveLook } from '@/utils/look';

// The old look's fonts, loaded as before the redesign (the redesign self-hosts Inter instead).
const OLD_LOOK_FONTS = [
  'https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap',
  'https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,100..900;1,100..900&display=swap',
];

export const metadata = {
  title: "Thapar EduTube",
  description: "Educational platform for Thapar University students",
  keywords: "education, learning, thapar, university, courses",
  viewport: "width=device-width, initial-scale=1",
  icons: {
    icon: '/favicon.png',
    shortcut: '/favicon.png',
    apple: '/favicon.png',
  },
};

export default async function RootLayout({ children }) {
  // EDUTUBE_REDESIGN is read per request (not baked in at build), so one image serves either look.
  await connection();
  const look = resolveLook(process.env);
  const isNew = look === 'new';

  return (
    // The boot script sets data-theme and data-side on <html> before hydration, hence the warning opt-out.
    // data-look picks the fonts and theme rules in globals.css.
    <html lang="en" className="scroll-smooth" data-look={look} suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {isNew ? (
          // Before first paint: the remembered theme and sidebar state (see component/shell/state.js).
          <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
        ) : (
          <>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
            {OLD_LOOK_FONTS.map((href) => (
              <link key={href} rel="stylesheet" href={href} />
            ))}
          </>
        )}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              // Suppress console output in production only (keep console on localhost and dev tunnel hosts).
              const h = window.location.hostname;
              const keepConsole =
                h === 'localhost' ||
                h === '127.0.0.1' ||
                h === '[::1]' ||
                h.endsWith('.dctofficethapar.xyz') ||
                h === 'dctofficethapar.xyz';
              if (!keepConsole) {
                const noop = () => {};
                window.console = {
                  ...window.console,
                  log: noop,
                  error: noop,
                  warn: noop,
                  info: noop,
                  debug: noop,
                };
              }
              
              // Suppress YouTube postMessage errors
              window.addEventListener('error', function(e) {
                if (e.message && e.message.includes('postMessage') && e.message.includes('youtube.com')) {
                  e.preventDefault();
                  return false;
                }
              });
            `,
          }}
        />
      </head>
      <body className="antialiased bg-gray-50 text-gray-900">
        <ConsoleSuppressionWrapper>
          <LookProvider look={look}>
            <div id="root" className="page-layout">
              {children}
            </div>
          </LookProvider>
        </ConsoleSuppressionWrapper>
        <Toaster 
          position="top-center"
          toastOptions={{
            duration: 4000,
            style: {
              background: '#ffffff',
              color: '#1a202c',
              borderRadius: '0.75rem',
              border: '1px solid #e2e8f0',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              fontSize: '0.875rem',
              fontWeight: '500',
              padding: '1rem 1.25rem',
            },
            success: {
              iconTheme: {
                primary: '#38a169',
                secondary: '#ffffff',
              },
            },
            error: {
              iconTheme: {
                primary: '#e53e3e',
                secondary: '#ffffff',
              },
            },
            loading: {
              iconTheme: {
                primary: '#4a5568',
                secondary: '#ffffff',
              },
            },
          }}
        />
      </body>
    </html>
  );
}
