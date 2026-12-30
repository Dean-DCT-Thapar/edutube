import Link from 'next/link';

/**
 * An entry's name, twice: beside the icon (full sidebar) and small under it (icon rail). shell.css
 * shows one and fades between them, so no text changes size or wraps while the sidebar moves.
 */
export function NavLabel({ children }) {
    return (
        <>
            <span className="a-nav-text">{children}</span>
            <span className="a-nav-mini" aria-hidden="true">{children}</span>
        </>
    );
}

export default function NavItem({ href, icon: Icon, label, active, onClick, children }) {
    const content = (
        <>
            {Icon ? <Icon aria-hidden="true" /> : children}
            <NavLabel>{label}</NavLabel>
        </>
    );
    if (!href) {
        return (
            <button type="button" className="a-nav-item" onClick={onClick} title={label}>
                {content}
            </button>
        );
    }
    return (
        <Link href={href} className="a-nav-item" aria-current={active ? 'page' : undefined} onClick={onClick} title={label}>
            {content}
        </Link>
    );
}
