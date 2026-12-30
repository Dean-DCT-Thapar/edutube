import Link from 'next/link';

/**
 * The frame both cards share: picture, title, one line under it. The whole card is the link.
 * With a `status`, a long `meta` is the part that gets cut, never the status after it.
 */
export default function CardLink({ href, thumb, title, meta, status }) {
    return (
        <Link href={href} className="a-card">
            {thumb}
            <div className="a-card-body">
                <h3 className="a-card-title">{title}</h3>
                {status ? (
                    <p className="a-card-meta a-card-status"><span>{meta}</span><span>&nbsp;· {status}</span></p>
                ) : (
                    <p className="a-card-meta">{meta}</p>
                )}
            </div>
        </Link>
    );
}
