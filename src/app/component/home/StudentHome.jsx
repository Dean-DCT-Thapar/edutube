'use client';
import Link from 'next/link';
import CourseCard from '../cards/CourseCard';
import LectureCard from '../cards/LectureCard';
import { continueStatus, newLectureMeta } from '../cards/cardText';
import useStudentHome from './useStudentHome';
import '../cards/cards.css';

function Section({ title, link, children }) {
    return (
        <section className="a-section">
            <div className="a-section-head">
                <h2>{title}</h2>
                {link && <Link href={link.href} className="a-link">{link.label}</Link>}
            </div>
            {children}
        </section>
    );
}

function Failed({ what, retry }) {
    return (
        <div className="a-empty" role="alert">
            <h3>Couldn&apos;t load {what}</h3>
            <p>Check your connection and try again.</p>
            <button type="button" className="a-link" onClick={retry}>Try again</button>
        </div>
    );
}

function Loading() {
    const cards = Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="a-card">
            <div className="a-thumb" />
            <div className="a-card-body">
                <span className="a-blank a-blank-title" />
                <span className="a-blank a-blank-meta" />
            </div>
        </div>
    ));
    return (
        <div aria-busy="true" aria-label="Loading your home page">
            {['a-shelf', 'a-grid a-phone-rows'].map((layout) => (
                <div key={layout} className="a-section">
                    <div className="a-section-head"><span className="a-blank a-blank-head" /></div>
                    <div className={layout}>{cards}</div>
                </div>
            ))}
        </div>
    );
}

/** A student's home: what to watch next, their courses, what's new. */
export default function StudentHome() {
    const { lists, retry } = useStudentHome();

    if (!lists) return <Loading />;
    const { resume, courses, fresh } = lists;
    if (!resume && !courses && !fresh) return <Failed what="your home page" retry={retry} />;

    return (
        <>
            <h1 className="sr-only">Home</h1>

            {resume?.length !== 0 && (
                <Section title="Continue watching" link={{ href: '/watchHistory', label: 'History' }}>
                    {resume ? (
                        <div className="a-shelf">
                            {resume.map((item) => (
                                <LectureCard
                                    key={item.course_instance_id}
                                    courseInstanceId={item.course_instance_id}
                                    courseCode={item.course_code}
                                    lecture={item.lecture}
                                    meta={item.course_name}
                                    status={continueStatus(item)}
                                />
                            ))}
                        </div>
                    ) : <Failed what="what you were watching" retry={retry} />}
                </Section>
            )}

            <Section title="Your courses" link={{ href: '/browse', label: 'Browse all courses' }}>
                {!courses && <Failed what="your courses" retry={retry} />}
                {courses?.length === 0 && (
                    <div className="a-empty">
                        <h3>No courses yet</h3>
                        <p>Courses you enrol in show up here, and their new lectures too.</p>
                    </div>
                )}
                {courses?.length > 0 && (
                    <div className="a-grid a-phone-rows">
                        {courses.map((course) => <CourseCard key={course.id} course={course} />)}
                    </div>
                )}
            </Section>

            {fresh?.length !== 0 && (
                <Section title="New lectures">
                    {fresh ? (
                        <div className="a-grid a-phone-rows">
                            {fresh.map((item) => (
                                <LectureCard
                                    key={item.lecture_id}
                                    courseInstanceId={item.course_instance_id}
                                    courseCode={item.course_code}
                                    lecture={item}
                                    meta={newLectureMeta(item)}
                                />
                            ))}
                        </div>
                    ) : <Failed what="new lectures" retry={retry} />}
                </Section>
            )}
        </>
    );
}
