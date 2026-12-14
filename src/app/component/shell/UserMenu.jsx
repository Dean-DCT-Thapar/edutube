'use client'
import { useEffect, useId, useRef, useState } from 'react';
import Avatar from '../Avatar';

/**
 * The top bar's avatar as a menu button (teacher and admin pages): who is signed in, then
 * `items` ({ id, label, icon, onSelect, disabled, separatorBefore }). Escape or a click outside closes it,
 * and focus goes back to the avatar.
 */
export default function UserMenu({ userId, name, email, roleName, items }) {
    const [open, setOpen] = useState(false);
    const buttonRef = useRef(null);
    const menuRef = useRef(null);
    const menuId = useId();

    useEffect(() => {
        if (!open) return undefined;
        const menu = menuRef.current;
        menu?.querySelector('[role="menuitem"]:not([disabled])')?.focus();

        const close = (returnFocus) => {
            setOpen(false);
            if (returnFocus) buttonRef.current?.focus();
        };
        const onKey = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                close(true);
                return;
            }
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
            const entries = [...(menu?.querySelectorAll('[role="menuitem"]:not([disabled])') ?? [])];
            if (!entries.length) return;
            event.preventDefault();
            const at = entries.indexOf(document.activeElement);
            const step = event.key === 'ArrowDown' ? 1 : -1;
            entries[(at + step + entries.length) % entries.length].focus();
        };
        const onPointer = (event) => {
            if (menu?.contains(event.target) || buttonRef.current?.contains(event.target)) return;
            close(false);
        };
        const onFocus = (event) => {
            if (menu?.contains(event.target) || buttonRef.current?.contains(event.target)) return;
            close(false);
        };
        document.addEventListener('keydown', onKey);
        document.addEventListener('pointerdown', onPointer);
        document.addEventListener('focusin', onFocus);
        return () => {
            document.removeEventListener('keydown', onKey);
            document.removeEventListener('pointerdown', onPointer);
            document.removeEventListener('focusin', onFocus);
        };
    }, [open]);

    const select = (item) => {
        setOpen(false);
        buttonRef.current?.focus();
        item.onSelect?.();
    };

    return (
        <div className="a-user">
            <button
                ref={buttonRef}
                type="button"
                className="a-me"
                aria-haspopup="menu"
                aria-expanded={open}
                aria-controls={open ? menuId : undefined}
                aria-label="Account menu"
                title={name || email || 'Account'}
                onClick={() => setOpen((v) => !v)}
            >
                <Avatar userId={userId} name={name || email} size={32} />
            </button>
            {open && (
                <div className="a-menu" id={menuId} ref={menuRef} role="menu" aria-label="Account">
                    <div className="a-menu-who">
                        <Avatar userId={userId} name={name || email} size={40} />
                        <div className="a-menu-who-text">
                            {name && <div className="a-menu-name">{name}</div>}
                            {email && <div className="a-menu-sub">{email}</div>}
                            {roleName && <div className="a-menu-sub">{roleName}</div>}
                        </div>
                    </div>
                    <div className="a-menu-sep" role="separator" />
                    {items.map((item) => {
                        const Icon = item.icon;
                        return [
                            item.separatorBefore && <div key={`${item.id}-sep`} className="a-menu-sep" role="separator" />,
                            <button
                                key={item.id}
                                type="button"
                                role="menuitem"
                                className="a-menu-item"
                                disabled={item.disabled}
                                onClick={() => select(item)}
                            >
                                {Icon && <Icon aria-hidden="true" />}
                                <span>{item.label}</span>
                            </button>,
                        ];
                    })}
                </div>
            )}
        </div>
    );
}
