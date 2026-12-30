'use client';
import { useId } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import PlayCircleOutlined from '@mui/icons-material/PlayCircleOutlined';
import Avatar from '../Avatar';
import SignInLink from '../SignInLink';
import CourseThumb from '../cards/CourseThumb';
import { clock, lectureHref } from '../cards/cardText';
import { teacherHref } from '../browse/browseText';
import useCourseOverview from './useCourseOverview';
import {
    allLectures, chapterMeta, lectureNumber, lectureStatus, primaryAction, totalLength, updatedText, watchedSummary,
} from './courseText';
import '../cards/cards.css';
import './course.css';

function Loading() {
    return (
        <div className="a-co" aria-busy="true" aria-label="Loading the course">
            <div>
                <div className="a-co-head">
                    <span className="a-blank a-blank-meta" />
                    <span className="a-blank a-co-blank-title" />
                    <span className="a-blank a-blank-meta" />
                </div>
                <div className="a-chapter">
                    <div className="a-chapter-head"><span className="a-blank a-blank-head" /></div>
                    {Array.from({ length: 5 }, (_, i) => (
                        <div key={i} className="a-lec"><span /><span className="a-blank a-blank-title" /></div>
                    ))}
                </div>
            </div>
            <div className="a-aside"><div className="a-thumb" /></div>
        </div>
    );
}

function Failed({ onRetry }) {
    return (
        <div className="a-empty" role="alert">
            <h3>Couldn&apos;t load this course</h3>
            <p>Check your connection and try again.</p>
            <button type="button" className="a-link" onClick={onRetry}>Try again</button>
        </div>
    );
}

function Byline({ course }) {
    return (
        <div className="a-co-meta">
            <Avatar userId={course.teacherUserId} name={course.teacherName} size={24} />
            <Link href={teacherHref(course.teacherId)}>{course.teacherName}</Link>
            {course.section && (
                <>
                    <span aria-hidden="true">·</span>
                    <span>{course.section}</span>
                </>
            )}
        </div>
    );
}

function PrimaryButton({ courseId, student, first, busy, onEnrol }) {
    const { label, lecture } = primaryAction({
        enrolled: student.kind === 'enrolled' || student.kind === 'failed',
        resume: student.resume,
        first,
    });
    const className = 'a-btn a-btn-primary';
    const content = (
        <>
            <PlayArrowRounded aria-hidden="true" />
            <span>{label}</span>
        </>
    );
    if (student.kind === 'guest') return <SignInLink className={className}>{content}</SignInLink>;
    if (student.kind === 'visitor') {
        return (
            <button type="button" className={className} onClick={() => onEnrol(lecture)} disabled={busy}>
                {content}
            </button>
        );
    }
    return <Link href={lectureHref(courseId, lecture)} className={className}>{content}</Link>;
}

function Actions({ courseId, lectures, student, busy, onEnrol, onLeave, onRetry }) {
    if (!student) {
        return <div className="a-co-actions" aria-hidden="true"><span className="a-blank a-co-blank-btn" /></div>;
    }
    const watched = student.kind === 'enrolled' ? watchedSummary(lectures, student.rows) : null;
    const [firstLecture] = lectures;
    return (
        <div className="a-co-actions">
            <PrimaryButton
                courseId={courseId}
                student={student}
                first={{ ...firstLecture, title: firstLecture.lecture_title }}
                busy={busy}
                onEnrol={onEnrol}
            />
            {watched && (
                <>
                    <span className="a-co-progress">
                        <span className="a-meter" aria-hidden="true"><i style={{ width: `${watched.percent}%` }} /></span>
                        {watched.text}
                    </span>
                    <button type="button" className="a-co-leave" onClick={onLeave} disabled={busy}>Leave course</button>
                </>
            )}
            {student.kind === 'failed' && (
                <span className="a-co-progress" role="alert">
                    Couldn&apos;t load your progress.
                    <button type="button" className="a-link" onClick={onRetry}>Try again</button>
                </span>
            )}
        </div>
    );
}

function LectureRow({ courseId, lecture, row, current }) {
    const { state, text } = lectureStatus(lecture, row);
    return (
        <Link href={lectureHref(courseId, lecture)} className="a-lec" aria-current={current ? 'true' : undefined}>
            <span className="a-lec-num">
                {/* The line under the title says the same in words. */}
                {state === 'watched' && <CheckCircleOutlined className="done" aria-hidden="true" />}
                {state === 'started' && <PlayCircleOutlined className="now" aria-hidden="true" />}
                {state === 'new' && lectureNumber(lecture)}
            </span>
            <span className="a-lec-body">
                <span className="a-lec-title">{lecture.lecture_title}</span>
                {text && <span className="a-lec-sub">{text}</span>}
            </span>
            <span className="a-lec-dur">{clock(lecture.duration)}</span>
        </Link>
    );
}

function Chapter({ courseId, chapter, student }) {
    const id = useId();
    const lectures = allLectures([chapter]);
    // The one lecture the main button resumes stands out.
    const currentId = student?.kind === 'enrolled' && student.resume?.state === 'resume'
        ? student.resume.lecture.lecture_id
        : null;
    return (
        <section className="a-chapter" aria-labelledby={id}>
            <div className="a-chapter-head">
                <h2 id={id}>{chapter.chapter_number}. {chapter.chapter_name}</h2>
                <p>{chapterMeta(lectures)}</p>
            </div>
            <div className="a-chapter-rows">
                {lectures.map((lecture) => (
                    <LectureRow
                        key={lecture.lecture_id}
                        courseId={courseId}
                        lecture={lecture}
                        row={student?.rows?.get(lecture.lecture_id)}
                        current={lecture.lecture_id === currentId}
                    />
                ))}
            </div>
        </section>
    );
}

function NoLectures({ teacherName, enrolled }) {
    return (
        <div className="a-empty">
            <h3>No lectures yet</h3>
            <p>
                {teacherName
                    ? `${teacherName} hasn't published any lectures for this course.`
                    : "This course doesn't have any lectures."}
                {enrolled && " New lectures show up on your home page when they're added."}
            </p>
        </div>
    );
}

function Facts({ lectures, chapterCount, updatedAt }) {
    const length = totalLength(lectures);
    const facts = [
        ['Lectures', lectures.length || 'None yet'],
        ['Chapters', chapterCount || 'None yet'],
        // Left out when some lecture's length isn't known: a part would look like the whole.
        (length || !lectures.length) && ['Total length', length ?? '—'],
        ['Updated', updatedText(updatedAt) ?? '—'],
    ].filter(Boolean);
    return (
        <dl className="a-dl">
            {facts.map(([name, value]) => (
                <div key={name}>
                    <dt>{name}</dt>
                    <dd>{value}</dd>
                </div>
            ))}
        </dl>
    );
}

/** A course: who teaches it, what's in it, and for its students where to carry on. */
export default function CourseView({ courseId }) {
    const { page, student, busy, retryPage, retryStudent, enrolAndOpen, leave } = useCourseOverview(courseId);
    if (!page) return <Loading />;
    if (page.failure === 'missing') notFound();
    if (page.failure) return <Failed onRetry={retryPage} />;

    const { course, chapters } = page;
    const lectures = allLectures(chapters);
    return (
        <div className="a-co">
            <div className="a-co-main">
                {course && (
                    <div className="a-co-head">
                        <p className="a-co-code">{course.code}</p>
                        <h1>{course.name}</h1>
                        <Byline course={course} />
                        {course.description && <p className="a-co-desc">{course.description}</p>}
                        {lectures.length > 0 && (
                            <Actions
                                courseId={courseId}
                                lectures={lectures}
                                student={student}
                                busy={busy}
                                onEnrol={enrolAndOpen}
                                onLeave={leave}
                                onRetry={retryStudent}
                            />
                        )}
                    </div>
                )}
                {lectures.length > 0 ? (
                    chapters.map((chapter) => (
                        <Chapter key={chapter.id} courseId={courseId} chapter={chapter} student={student} />
                    ))
                ) : (
                    <NoLectures teacherName={course?.teacherName} enrolled={student?.kind === 'enrolled'} />
                )}
            </div>
            <aside className="a-aside" aria-label="About this course">
                <CourseThumb {...course?.thumb} />
                <Facts lectures={lectures} chapterCount={chapters.length} updatedAt={course?.updatedAt} />
            </aside>
        </div>
    );
}
