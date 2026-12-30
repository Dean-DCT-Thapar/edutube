import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import Mockup from '../_lib/Mockup';

export const metadata = { title: 'Analytics mockups', robots: { index: false, follow: false } };

/** Mockups of the admin analytics page (plan F2). Made-up data; removed once the real pages exist. */
export default async function AnalyticsMockups({ params }) {
    const { view = [] } = await params;
    const [name = 'index', ...rest] = view;
    if (rest.length || !['index', 'admin', 'teacher'].includes(name)) notFound();
    return <Suspense><Mockup view={name} /></Suspense>;
}
