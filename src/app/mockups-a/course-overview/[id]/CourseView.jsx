"use client";

import Link from "next/link";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import PlayCircleOutlined from "@mui/icons-material/PlayCircleOutlined";
import { Shell, BASE } from "../../_lib/shell";
import { Avatar } from "../../_lib/avatar";
import { Thumb } from "../../_lib/cards";
import {
  courseById,
  courseProgress,
  enrolledIds,
  flatLectures,
  fmt,
  fmtLong,
  lectureState,
  nextLecture,
  plural,
  teacherOf,
  totalSeconds,
} from "../../_lib/data";

function LectureRow({ course, lecture }) {
  const state = lectureState(course, lecture.key);
  const p = courseProgress(course);
  const sub =
    state === "done"
      ? "Watched"
      : state === "current"
        ? `${fmt(lecture.dur - p.at.t)} left`
        : null;
  return (
    <Link
      href={`${BASE}/course_page/${course.id}?l=${lecture.key}`}
      className="a-lec"
      aria-current={state === "current" ? "true" : undefined}
    >
      <span className="a-lec-num">
        {state === "done" ? (
          <CheckCircleOutlined className="done" aria-label="Watched" />
        ) : state === "current" ? (
          <PlayCircleOutlined className="now" aria-label="In progress" />
        ) : (
          lecture.key
        )}
      </span>
      <span style={{ minWidth: 0 }}>
        <span className="a-lec-title">{lecture.title}</span>
        {sub && <span className="a-lec-sub" style={{ display: "block" }}>{sub}</span>}
      </span>
      <span className="a-lec-dur">{fmt(lecture.dur)}</span>
    </Link>
  );
}

export default function CourseView({ id }) {
  const course = courseById(id) || courseById(2);
  const teacher = teacherOf(course);
  const p = courseProgress(course);
  const all = flatLectures(course);
  const next = nextLecture(course);
  const enrolled = enrolledIds.includes(course.id);
  const active = enrolled ? `course-${course.id}` : "browse";

  let action = null;
  if (!all.length) action = null;
  else if (!enrolled) action = { label: "Enrol and start", href: `${BASE}/course_page/${course.id}?l=1.1` };
  else if (next)
    action = {
      label: next.t ? `Resume ${next.lecture.key} · ${next.lecture.title}` : `Start ${next.lecture.key} · ${next.lecture.title}`,
      href: `${BASE}/course_page/${course.id}?l=${next.lecture.key}`,
    };

  return (
    <Shell active={active}>
      <div className="a-co">
        <div>
          <div className="a-co-head">
            <p className="t-13 muted">
              {course.code} · {course.dept} · Semester {course.semester}
            </p>
            <h1 className="t-30" style={{ marginTop: 4 }}>
              {course.name}
            </h1>
            <div className="a-co-meta">
              <Avatar avatar={teacher.avatar} name={teacher.name} size={24} />
              <Link href="#">{teacher.name}</Link>
              <span aria-hidden="true">·</span>
              <span>{course.instance}</span>
            </div>
            <p className="a-co-desc">{course.desc}</p>
            {(action || (enrolled && p.total > 0)) && (
              <div className="a-co-actions">
                {action && (
                  <Link href={action.href} className="a-btn a-btn-primary">
                    <PlayArrowRounded />
                    {action.label}
                  </Link>
                )}
                {enrolled && p.total > 0 && (
                  <span className="a-co-progress">
                    <span className="a-meter" aria-hidden="true">
                      <i style={{ width: `${p.pct}%` }} />
                    </span>
                    {p.done} of {p.total} watched
                  </span>
                )}
              </div>
            )}
          </div>

          {all.length ? (
            course.chapters.map((ch, ci) => {
              const secs = ch.lectures.reduce((n, l) => n + l.dur, 0);
              return (
                <section className="a-chapter" key={ch.name}>
                  <div className="a-chapter-head">
                    <h2 className="t-16" style={{ fontWeight: 600 }}>
                      {ci + 1}. {ch.name}
                    </h2>
                    <p>
                      {plural(ch.lectures.length, "lecture")} · {fmtLong(secs)}
                    </p>
                  </div>
                  <div style={{ paddingTop: 4 }}>
                    {all
                      .filter((l) => l.ci === ci + 1)
                      .map((l) => (
                        <LectureRow key={l.key} course={course} lecture={l} />
                      ))}
                  </div>
                </section>
              );
            })
          ) : (
            <div className="a-empty">
              <p className="t-16" style={{ fontWeight: 600 }}>
                No lectures yet
              </p>
              <p className="muted">
                {teacher.name} hasn&apos;t published any lectures for this course. New lectures show up on your home
                page when they&apos;re added.
              </p>
            </div>
          )}
        </div>

        <aside className="a-aside">
          {all.length ? (
            <Thumb course={course} lecture={all[0]} pct={0} />
          ) : (
            <Thumb course={course} pct={0} />
          )}
          <dl className="a-dl">
            <div>
              <dt>Lectures</dt>
              <dd>{p.total || "None yet"}</dd>
            </div>
            <div>
              <dt>Chapters</dt>
              <dd>{course.chapters.length || "None yet"}</dd>
            </div>
            <div>
              <dt>Total length</dt>
              <dd>{p.total ? fmtLong(totalSeconds(course)) : "—"}</dd>
            </div>
            <div>
              <dt>Updated</dt>
              <dd>{course.updated}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </Shell>
  );
}
