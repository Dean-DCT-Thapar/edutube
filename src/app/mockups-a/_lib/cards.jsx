"use client";

import Link from "next/link";
import Frame from "./Frame";
import { BASE } from "./shell";
import { courseProgress, flatLectures, fmt, lectureCount, plural, teacherOf } from "./data";

/** 16:9 media, radius 8. A drawn lecture frame, or a flat tile with the course code. */
export function Thumb({ course, lecture, duration, pct }) {
  const started = pct > 0;
  return (
    <div className={`a-thumb${started ? " a-progress" : ""}`}>
      {lecture ? <Frame course={course} lecture={lecture} /> : <span className="a-tile">{course.code}</span>}
      {duration != null && <span className="a-badge">{fmt(duration)}</span>}
      {started && (
        <span className="a-bar" aria-label={`${pct}% watched`}>
          <i style={{ width: `${pct}%` }} />
        </span>
      )}
    </div>
  );
}

/** A course: thumbnail, title, one meta line. The whole card is the link. */
export function CourseCard({ course }) {
  const p = courseProgress(course);
  const first = flatLectures(course)[0];
  const teacher = teacherOf(course);
  const count = lectureCount(course);
  return (
    <Link href={`${BASE}/course-overview/${course.id}`} className="a-card">
      <Thumb course={course} lecture={first} pct={p.enrolled ? Math.max(p.pct, p.at ? 3 : 0) : 0} />
      <div className="a-card-body">
        <div style={{ minWidth: 0 }}>
          <h3 className="a-card-title">{course.name}</h3>
          <p className="a-card-meta">
            {course.code} · {teacher.name} · {count ? plural(count, "lecture") : "No lectures yet"}
          </p>
        </div>
      </div>
    </Link>
  );
}

/** A lecture: thumbnail with duration (and progress), title, one meta line. */
export function LectureCard({ course, lecture, meta, t = 0 }) {
  const pct = t ? Math.round((t / lecture.dur) * 100) : 0;
  return (
    <Link href={`${BASE}/course_page/${course.id}?l=${lecture.key}`} className="a-card">
      <Thumb course={course} lecture={lecture} duration={lecture.dur} pct={pct} />
      <div className="a-card-body">
        <div style={{ minWidth: 0 }}>
          <h3 className="a-card-title">{lecture.title}</h3>
          <p className="a-card-meta">{meta}</p>
        </div>
      </div>
    </Link>
  );
}
