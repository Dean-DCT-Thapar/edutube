"use client";

import Link from "next/link";
import { Shell, BASE } from "../_lib/shell";
import { CourseCard, LectureCard } from "../_lib/cards";
import { courses, courseById, enrolledIds, fmt, lectureAt, progress, recentlyAdded, teacherOf } from "../_lib/data";

// Student home. No greeting, no stats: what to watch next, your courses, what's new.
export default function DashboardMockup() {
  const resume = enrolledIds
    .map((id) => courseById(id))
    .filter((c) => progress[c.id]?.at)
    .map((c) => ({ course: c, lecture: lectureAt(c, progress[c.id].at.key), t: progress[c.id].at.t, when: progress[c.id].lastWatched }));
  const mine = enrolledIds.map((id) => courses.find((c) => c.id === id));

  return (
    <Shell active="home">
      <section className="a-section">
        <div className="a-section-head">
          <h2 className="t-20">Continue watching</h2>
          <Link href="#" className="a-link">
            History
          </Link>
        </div>
        <div className="a-shelf">
          {resume.map(({ course, lecture, t }) => (
            <LectureCard
              key={course.id}
              course={course}
              lecture={lecture}
              t={t}
              meta={`${course.name} · ${fmt(lecture.dur - t)} left`}
            />
          ))}
        </div>
      </section>

      <section className="a-section">
        <div className="a-section-head">
          <h2 className="t-20">Your courses</h2>
          <Link href={`${BASE}/browse`} className="a-link">
            Browse all courses
          </Link>
        </div>
        <div className="a-grid a-phone-rows">
          {mine.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      </section>

      <section className="a-section">
        <div className="a-section-head">
          <h2 className="t-20">New lectures</h2>
        </div>
        <div className="a-grid a-phone-rows">
          {recentlyAdded.map(({ courseId, key, when }) => {
            const c = courseById(courseId);
            const l = lectureAt(c, key);
            return (
              <LectureCard
                key={`${courseId}-${key}`}
                course={c}
                lecture={l}
                meta={`${c.code} · ${teacherOf(c).name} · ${when}`}
              />
            );
          })}
        </div>
      </section>
    </Shell>
  );
}
