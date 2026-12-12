import "@fontsource-variable/inter";
import "./globals.css";
import { BOOT_SCRIPT } from './component/shell/state';
import { Toaster } from 'react-hot-toast';
import ConsoleSuppressionWrapper from './providers';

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

export default function RootLayout({ children }) {
  return (
    // The boot script sets data-theme and data-side on <html> before hydration, hence the warning opt-out.
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        {/* Before first paint: the remembered theme and sidebar state (see component/shell/state.js). */}
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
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
          <div id="root" className="page-layout">
            {children}
          </div>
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
