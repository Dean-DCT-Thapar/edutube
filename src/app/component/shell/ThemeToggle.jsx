'use client'
import DarkModeOutlined from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlined from '@mui/icons-material/LightModeOutlined';
import { effectiveTheme, nextTheme, saveTheme } from './state';

// Until it is pressed the theme follows the system; afterwards the choice is kept per browser.
// The icon is chosen in CSS (a-when-light / a-when-dark), so it is right before hydration.
export default function ThemeToggle() {
    const flip = () => {
        const root = document.documentElement;
        const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const next = nextTheme(effectiveTheme(root.getAttribute('data-theme'), systemDark));
        root.setAttribute('data-theme', next);
        saveTheme(window.localStorage, next);
    };
    return (
        <button type="button" className="a-icon-btn" onClick={flip} aria-label="Switch light or dark theme" title="Light or dark theme">
            <DarkModeOutlined className="a-when-light" aria-hidden="true" />
            <LightModeOutlined className="a-when-dark" aria-hidden="true" />
        </button>
    );
}
