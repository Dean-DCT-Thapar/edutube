import Link from 'next/link';

export default function NavItem({ href, icon: Icon, label, active, onClick, children }) {
    const content = (
        <>
            {Icon ? <Icon aria-hidden="true" /> : children}
            <span>{label}</span>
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
