"use client";

import Link from "next/link";
import PlayArrowRounded from "@mui/icons-material/PlayArrowRounded";
import SkipNextRounded from "@mui/icons-material/SkipNextRounded";
import VolumeUpOutlined from "@mui/icons-material/VolumeUpOutlined";
import SubtitlesOutlined from "@mui/icons-material/SubtitlesOutlined";
import SettingsOutlined from "@mui/icons-material/SettingsOutlined";
import FullscreenRounded from "@mui/icons-material/FullscreenRounded";
import CheckCircleOutlined from "@mui/icons-material/CheckCircleOutlined";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import Frame from "../../_lib/Frame";
import { Shell, BASE } from "../../_lib/shell";
import { Avatar } from "../../_lib/avatar";
import { Thumb } from "../../_lib/cards";
import {
  courseById,
  courseProgress,
  enrolledIds,
  flatLectures,
  fmt,
  lectureAt,
  lectureState,
  nextLecture,
  teacherOf,
} from "../../_lib/data";

export default function WatchView({ id, lectureKey }) {
  const course = courseById(id) && flatLectures(courseById(id)).length ? courseById(id) : courseById(2);
  const all = flatLectures(course);
  const lecture = (lectureKey && lectureAt(course, lectureKey)) || nextLecture(course)?.lecture || all[0];
  const idx = all.findIndex((l) => l.key === lecture.key);
  const prev = all[idx - 1];
  const next = all[idx + 1];
  const teacher = teacherOf(course);
  const p = courseProgress(course);
  const state = lectureState(course, lecture.key);
  const t = state === "current" ? p.at.t : 0;
  const pct = (t / lecture.dur) * 100;
  const enrolled = enrolledIds.includes(course.id);

  return (
    <Shell active={enrolled ? `course-${course.id}` : "browse"}>
      <div className="a-watch">
        <div>
          <div className="a-player">
            <Frame course={course} lecture={lecture} />
            <div className="a-controls">
              <div className="a-scrub" aria-hidden="true">
                <i style={{ width: `${pct}%` }} />
                <b style={{ left: `${pct}%` }} />
              </div>
              <div className="a-ctrl-row">
                <PlayArrowRounded aria-label="Play" />
                {next && <SkipNextRounded aria-label="Next lecture" />}
                <VolumeUpOutlined aria-label="Volume" />
                <span style={{ marginLeft: 6, fontVariantNumeric: "tabular-nums" }}>
                  {fmt(t)} / {fmt(lecture.dur)}
                </span>
                <span className="end">
                  <SubtitlesOutlined aria-label="Captions" />
                  <SettingsOutlined aria-label="Settings" />
                  <FullscreenRounded aria-label="Full screen" />
                </span>
              </div>
            </div>
          </div>

          <h1 className="a-watch-title t-20">{lecture.title}</h1>

          <div className="a-byline">
            <Avatar avatar={teacher.avatar} name={teacher.name} size={40} />
            <div className="a-byline-text">
              <b>{teacher.name}</b>
              <span>
                <Link href={`${BASE}/course-overview/${course.id}`}>
                  {course.code} · {course.name}
                </Link>
              </span>
            </div>
            <div className="a-steps">
              {prev ? (
                <Link className="a-btn a-btn-secondary" href={`${BASE}/course_page/${course.id}?l=${prev.key}`}>
                  <ChevronLeftRounded />
                  Previous
                </Link>
              ) : null}
              {next ? (
                <Link className="a-btn a-btn-secondary" href={`${BASE}/course_page/${course.id}?l=${next.key}`}>
                  Next
                  <ChevronRightRounded />
                </Link>
              ) : null}
            </div>
          </div>

          <div className="a-desc">
            <b>
              Lecture {lecture.key} · {lecture.chapter.name}
            </b>
            <p style={{ marginTop: 4 }}>
              {lecture.desc || lecture.chapter.desc || `Part of ${course.name}, taught by ${teacher.name}.`}
            </p>
          </div>
        </div>

        <aside className="a-playlist" aria-label="Lectures in this course">
          <div className="a-playlist-head">
            <b>{course.name}</b>
            <span>
              {enrolled ? `${p.done} of ${p.total} watched` : `${p.total} lectures`} · {teacher.name}
            </span>
          </div>
          <div className="a-playlist-body">
            {course.chapters.map((ch, ci) => (
              <div key={ch.name}>
                <div className="a-pl-chapter">
                  {ci + 1}. {ch.name}
                </div>
                {all
                  .filter((l) => l.ci === ci + 1)
                  .map((l) => {
                    const s = lectureState(course, l.key);
                    const here = l.key === lecture.key;
                    const lp = s === "current" ? Math.round((p.at.t / l.dur) * 100) : 0;
                    return (
                      <Link
                        key={l.key}
                        href={`${BASE}/course_page/${course.id}?l=${l.key}`}
                        className="a-pl-item"
                        aria-current={here ? "true" : undefined}
                      >
                        <span className="a-lec-num">
                          {here ? (
                            <PlayArrowRounded className="now" aria-label="Playing" />
                          ) : s === "done" ? (
                            <CheckCircleOutlined className="done" aria-label="Watched" />
                          ) : (
                            l.li
                          )}
                        </span>
                        <Thumb course={course} lecture={l} duration={l.dur} pct={lp} />
                        <span style={{ minWidth: 0 }}>
                          <span className="a-pl-title">{l.title}</span>
                          <span className="a-pl-sub" style={{ display: "block" }}>
                            {s === "done" ? "Watched" : s === "current" ? `${fmt(l.dur - p.at.t)} left` : `Lecture ${l.key}`}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </Shell>
  );
}
