// Both logos are in the page; shell.css shows the dark-mode one (the inverted logo), before any script runs.
export default function Logo() {
    return (
        <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="a-logo a-logo-light" src="/main-site-logo.svg" alt="Thapar EduTube" width="128" height="26" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="a-logo a-logo-dark" src="/logo-on-dark.svg" alt="Thapar EduTube" width="128" height="26" />
        </>
    );
}
