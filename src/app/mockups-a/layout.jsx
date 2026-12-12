import "@fontsource-variable/inter";
import "./a.css";

export const metadata = {
  title: "EduTube mockups, direction A",
  robots: { index: false },
};

// ?theme=dark or ?theme=light forces a theme; otherwise the system setting wins.
// The sidebar state (full or the collapsed rail) is remembered per browser; ?side= overrides it.
const THEME_SCRIPT = `(function(){try{var q=new URLSearchParams(location.search),d=document.documentElement,t=q.get('theme');if(t==='dark'||t==='light')d.setAttribute('data-theme',t);var s=q.get('side');if(s!=='rail'&&s!=='full')s=localStorage.getItem('edutube-sidebar');if(s==='rail'||s==='full')d.setAttribute('data-side',s);}catch(e){}})();`;

export default function MockupsALayout({ children }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      <div className="ma">{children}</div>
    </>
  );
}
