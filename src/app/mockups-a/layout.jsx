import "@fontsource-variable/inter";
import "./a.css";

export const metadata = {
  title: "EduTube mockups, direction A",
  robots: { index: false },
};

// ?theme=dark or ?theme=light forces a theme; otherwise the system setting wins.
const THEME_SCRIPT = `(function(){try{var t=new URLSearchParams(location.search).get('theme');if(t==='dark'||t==='light')document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

export default function MockupsALayout({ children }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <div className="ma">{children}</div>
    </>
  );
}
