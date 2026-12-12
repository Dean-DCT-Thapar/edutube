"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import FileUploadOutlined from "@mui/icons-material/FileUploadOutlined";
import CheckCircleOutlineRounded from "@mui/icons-material/CheckCircleOutlineRounded";
import { Shell, BASE } from "../../../_lib/shell";
import { Thumb } from "../../../_lib/cards";
import Photo, { PHOTO_H, PHOTO_W } from "../../../_lib/Photo";
import { admin, courseById, departments, flatLectures, lectureCount, plural, teacherOf } from "../../../_lib/data";

// Admin: edit a course. The thumbnail is admin-only (teachers can't change it).
// With no upload, cards show the first lecture's video frame. An upload is cropped to
// 16:9 and goes live as soon as it's saved; removing it brings the first frame back.

const START = { x: 120, y: 150, w: 960 };
const MIN_W = 560;

function clampCrop({ x, y, w }) {
  const cw = Math.min(PHOTO_W, Math.max(MIN_W, w));
  const ch = (cw * 9) / 16;
  return {
    w: cw,
    x: Math.min(PHOTO_W - cw, Math.max(0, x)),
    y: Math.min(PHOTO_H - ch, Math.max(0, y)),
  };
}

function Cropper({ crop, setCrop }) {
  const box = useRef(null);
  const drag = useRef(null);
  const pct = (v, of) => `${(v / of) * 100}%`;
  const h = (crop.w * 9) / 16;

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { px: e.clientX, py: e.clientY, start: crop };
  };
  const move = (e) => {
    if (!drag.current || !box.current) return;
    const scale = PHOTO_W / box.current.clientWidth;
    const { px, py, start } = drag.current;
    setCrop(clampCrop({ ...start, x: start.x + (e.clientX - px) * scale, y: start.y + (e.clientY - py) * scale }));
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <div>
      <div className="a-crop" ref={box}>
        <Photo />
        <div
          className="a-crop-box"
          style={{ left: pct(crop.x, PHOTO_W), top: pct(crop.y, PHOTO_H), width: pct(crop.w, PHOTO_W), height: pct(h, PHOTO_H) }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          role="slider"
          aria-label="Crop area: drag to move"
          aria-valuenow={Math.round(crop.y)}
        >
          <i className="a-crop-grid" />
          <b className="tl" />
          <b className="tr" />
          <b className="bl" />
          <b className="br" />
        </div>
      </div>
      <div className="a-zoom">
        <label htmlFor="crop-zoom">Zoom</label>
        <input
          id="crop-zoom"
          type="range"
          min="0"
          max="100"
          value={Math.round(((PHOTO_W - crop.w) / (PHOTO_W - MIN_W)) * 100)}
          onChange={(e) => {
            const w = PHOTO_W - (Number(e.target.value) / 100) * (PHOTO_W - MIN_W);
            const cx = crop.x + crop.w / 2;
            const cy = crop.y + (crop.w * 9) / 32;
            setCrop(clampCrop({ w, x: cx - w / 2, y: cy - (w * 9) / 32 }));
          }}
        />
      </div>
    </div>
  );
}

function PreviewCard({ course, crop }) {
  const teacher = teacherOf(course);
  return (
    <div className="a-card" aria-label="How the course card will look">
      <div className="a-thumb">
        <Photo crop={crop} />
      </div>
      <div className="a-card-body">
        <div style={{ minWidth: 0 }}>
          <h3 className="a-card-title">{course.name}</h3>
          <p className="a-card-meta">
            {course.code} · {teacher.name} · {plural(lectureCount(course), "lecture")}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function CourseEditView({ courseId, initialThumb = "default" }) {
  const course = courseById(courseId);
  const teacher = teacherOf(course);
  const first = flatLectures(course)[0];
  const [mode, setMode] = useState(initialThumb);
  const [crop, setCrop] = useState(START);
  const [saved, setSaved] = useState(initialThumb === "custom" ? START : null);
  const [justSaved, setJustSaved] = useState(initialThumb === "custom");
  const file = useRef(null);

  const pick = () => file.current?.click();
  const onFile = () => {
    setCrop(START);
    setJustSaved(false);
    setMode("crop");
  };
  const save = () => {
    setSaved(crop);
    setJustSaved(true);
    setMode("custom");
  };
  const remove = () => {
    setSaved(null);
    setJustSaved(false);
    setMode("default");
  };

  return (
    <Shell active="courses" role="admin">
      <div className="a-admin">
        <p className="a-crumb">
          <Link href="#">Courses</Link> / {course.code}
        </p>
        <h1 className="t-24">{course.name}</h1>
        <p className="a-admin-meta">
          {course.dept} · Semester {course.semester} · {teacher.name} · {plural(lectureCount(course), "lecture")}
        </p>

        <section className="a-panel">
          <h2 className="t-16" style={{ fontWeight: 600 }}>
            Thumbnail
          </h2>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={onFile} />

          {mode === "crop" ? (
            <div className="a-thumb-edit is-crop">
              <div>
                <p className="a-step">Crop to 16:9. Drag the frame to move it.</p>
                <Cropper crop={crop} setCrop={setCrop} />
                <p className="a-hint">whiteboard-er-diagram.jpg · 4032 × 3024</p>
              </div>
              <div className="a-thumb-side">
                <p className="a-step">Preview</p>
                <PreviewCard course={course} crop={crop} />
                <p className="a-hint">Students see it on course cards and the course page as soon as you save.</p>
                <div className="a-picker-actions">
                  <button type="button" className="a-btn a-btn-primary" onClick={save}>
                    Save thumbnail
                  </button>
                  <button type="button" className="a-btn a-btn-ghost" onClick={() => setMode(saved ? "custom" : "default")}>
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="a-thumb-edit">
              <div className="a-thumb-now">
                {mode === "custom" && saved ? (
                  <div className="a-thumb">
                    <Photo crop={saved} />
                  </div>
                ) : (
                  <Thumb course={course} lecture={first} />
                )}
              </div>
              <div className="a-thumb-side">
                {mode === "custom" ? (
                  <>
                    <h3 className="a-thumb-title">Custom image</h3>
                    <p className="a-thumb-text">Uploaded today by {admin.name}.</p>
                    {justSaved && (
                      <p className="a-saved" role="status">
                        <CheckCircleOutlineRounded />
                        Saved. Students see the new thumbnail now.
                      </p>
                    )}
                    <div className="a-picker-actions">
                      <button type="button" className="a-btn a-btn-secondary" onClick={pick}>
                        <FileUploadOutlined />
                        Replace image
                      </button>
                      <button type="button" className="a-btn a-btn-danger" onClick={remove}>
                        Remove
                      </button>
                    </div>
                    <p className="a-hint">Removing it brings back the first lecture&apos;s frame.</p>
                  </>
                ) : (
                  <>
                    <h3 className="a-thumb-title">First lecture&apos;s frame</h3>
                    <p className="a-thumb-text">
                      No custom image, so cards show the opening frame of {first.key}, “{first.title}”.
                    </p>
                    <div className="a-picker-actions">
                      <button type="button" className="a-btn a-btn-secondary" onClick={pick}>
                        <FileUploadOutlined />
                        Upload image
                      </button>
                    </div>
                    <p className="a-hint">JPG, PNG or WebP, at least 1280 × 720. You crop it to 16:9 before it&apos;s saved.</p>
                  </>
                )}
              </div>
            </div>
          )}
          <p className="a-hint a-hint-rule">Only admins can change a course&apos;s thumbnail. Teachers see it but can&apos;t edit it.</p>
        </section>

        <section className="a-panel">
          <h2 className="t-16" style={{ fontWeight: 600 }}>
            Details
          </h2>
          <form className="a-form" onSubmit={(e) => e.preventDefault()}>
            <div className="a-field a-span-2">
              <label htmlFor="f-name">Course name</label>
              <input id="f-name" className="a-input" defaultValue={course.name} />
            </div>
            <div className="a-field">
              <label htmlFor="f-code">Course code</label>
              <input id="f-code" className="a-input" defaultValue={course.code} />
            </div>
            <div className="a-field">
              <label htmlFor="f-dept">Department</label>
              <select id="f-dept" className="a-input" defaultValue={course.dept}>
                {departments.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </div>
            <div className="a-field">
              <label htmlFor="f-sem">Semester</label>
              <select id="f-sem" className="a-input" defaultValue={course.semester}>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div className="a-field">
              <label htmlFor="f-teacher">Teacher</label>
              <input id="f-teacher" className="a-input" defaultValue={`${teacher.name} · ${course.instance}`} readOnly />
            </div>
            <div className="a-field a-span-2">
              <label htmlFor="f-desc">Description</label>
              <textarea id="f-desc" className="a-input a-textarea" rows={3} defaultValue={course.desc} />
            </div>
            <div className="a-span-2">
              <button type="submit" className="a-btn a-btn-primary">
                Save changes
              </button>
            </div>
          </form>
        </section>
      </div>
    </Shell>
  );
}
