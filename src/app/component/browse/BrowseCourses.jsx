'use client';
import { useId } from 'react';
import Link from 'next/link';
import KeyboardArrowDownOutlined from '@mui/icons-material/KeyboardArrowDownOutlined';
import Avatar from '../Avatar';
import CourseCard from '../cards/CourseCard';
import LectureCard from '../cards/LectureCard';
import SearchBox from './SearchBox';
import useBrowse from './useBrowse';
import {
    SEARCH_SORTS, SORTS, countText, lectureResultMeta, sortCourses, teacherHref, teacherMeta,
} from './browseText';
import '../cards/cards.css';
import './browse.css';

// Course matches shown before "Show all", so the lectures under them stay in reach.
const FIRST_COURSES = 12;

function SortChip({ sorts, value, onChange }) {
    return (
        <label className="a-chip">
            <span className="sr-only">Sort courses by</span>
            <select value={value} onChange={(event) => onChange(event.target.value)}>
                {sorts.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
            <KeyboardArrowDownOutlined aria-hidden="true" />
        </label>
    );
}

function Section({ title, end, children }) {
    const id = useId();
    return (
        <section className="a-section" aria-labelledby={id}>
            <div className="a-section-head">
                <h2 id={id}>{title}</h2>
                {end}
            </div>
            {children}
        </section>
    );
}

function MoreButton({ onClick, busy, children }) {
    return (
        <button type="button" className="a-btn a-btn-secondary a-more" onClick={onClick} disabled={busy}>
            {busy ? 'Loading...' : children}
        </button>
    );
}

function Loading() {
    return (
        <div aria-busy="true" aria-label="Loading courses">
            <div className="a-toolbar"><span className="a-blank a-blank-meta" /></div>
            <div className="a-grid a-phone-rows">
                {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} className="a-card">
                        <div className="a-thumb" />
                        <div className="a-card-body">
                            <span className="a-blank a-blank-title" />
                            <span className="a-blank a-blank-meta" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

const CourseGrid = ({ courses }) => (
    <div className="a-grid a-phone-rows">
        {courses.map((course) => <CourseCard key={course.id} course={course} />)}
    </div>
);

function AllCourses({ courses, view, setView }) {
    if (!courses.length) {
        return (
            <div className="a-empty">
                <h3>No courses yet</h3>
                <p>Courses show up here once they are added.</p>
            </div>
        );
    }
    return (
        <>
            <div className="a-toolbar">
                <p className="a-count">{countText({ courses: courses.length })}</p>
                <SortChip sorts={SORTS} value={view.sort} onChange={(sort) => setView({ ...view, sort })} />
            </div>
            <CourseGrid courses={sortCourses(courses, view.sort)} />
        </>
    );
}

function Results({ query, lists, view, setView, showMore, loadingMore }) {
    const { courses, teachers, lectures } = lists;
    if (!courses.rows.length && !teachers.rows.length && !lectures.rows.length) {
        return (
            <div className="a-empty">
                <h3>Nothing matches “{query}”</h3>
                <p>Try a course code like UCS405, a teacher&apos;s name, or fewer words.</p>
                <Link href="/browse" className="a-link">Browse all courses</Link>
            </div>
        );
    }
    const sorted = sortCourses(courses.rows, view.sort);
    const shown = view.allCourses ? sorted : sorted.slice(0, FIRST_COURSES);
    return (
        <>
            <p className="a-count" role="status">
                {countText({
                    courses: courses.total,
                    lectures: lectures.total,
                    // The total also counts teachers without courses, who aren't shown.
                    teachers: teachers.hasMore ? 0 : teachers.rows.length,
                })}
            </p>

            {teachers.rows.length > 0 && (
                <Section title="Teachers">
                    <div className="a-people">
                        {teachers.rows.map((teacher) => (
                            <Link key={teacher.id} href={teacherHref(teacher.id)} className="a-person">
                                <Avatar userId={teacher.user_id} name={teacher.name} size={40} />
                                <span>
                                    <b>{teacher.name}</b>
                                    <span>{teacherMeta(teacher)}</span>
                                </span>
                            </Link>
                        ))}
                    </div>
                    {teachers.hasMore && (
                        <MoreButton onClick={() => showMore('teachers')} busy={loadingMore === 'teachers'}>
                            Show more teachers
                        </MoreButton>
                    )}
                </Section>
            )}

            {courses.rows.length > 0 && (
                <Section
                    title="Courses"
                    end={courses.rows.length > 1 && (
                        <SortChip sorts={SEARCH_SORTS} value={view.sort} onChange={(sort) => setView({ ...view, sort })} />
                    )}
                >
                    <CourseGrid courses={shown} />
                    {shown.length < sorted.length && (
                        <MoreButton onClick={() => setView({ ...view, allCourses: true })}>
                            Show all {sorted.length} courses
                        </MoreButton>
                    )}
                </Section>
            )}

            {lectures.rows.length > 0 && (
                <Section title="Lectures">
                    <div className="a-rows">
                        {lectures.rows.map((lecture) => (
                            <LectureCard
                                key={lecture.id}
                                courseInstanceId={lecture.course_instance_id}
                                courseCode={lecture.course_code}
                                lecture={lecture}
                                meta={lectureResultMeta(lecture)}
                            />
                        ))}
                    </div>
                    {lectures.hasMore && (
                        <MoreButton onClick={() => showMore('lectures')} busy={loadingMore === 'lectures'}>
                            Show more lectures
                        </MoreButton>
                    )}
                </Section>
            )}
        </>
    );
}

/** Browse: every course or, with a `query`, the courses, lectures and teachers that match it. */
export default function BrowseCourses({ query }) {
    const { lists, failed, retry, ...rest } = useBrowse(query);

    let body = <Loading />;
    if (failed) {
        body = (
            <div className="a-empty" role="alert">
                <h3>{query ? "Couldn't search" : "Couldn't load the courses"}</h3>
                <p>Check your connection and try again.</p>
                <button type="button" className="a-link" onClick={retry}>Try again</button>
            </div>
        );
    } else if (lists) {
        body = query
            ? <Results query={query} lists={lists} {...rest} />
            : <AllCourses courses={lists.courses.rows} {...rest} />;
    }

    return (
        <div className="a-browse">
            {/* On phones the top bar has only a search button, which leads here. */}
            <div className="a-browse-search"><SearchBox /></div>
            <h1>{query ? <>Results for “{query}”</> : 'Browse courses'}</h1>
            {body}
        </div>
    );
}
