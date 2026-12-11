"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import ShuffleRounded from "@mui/icons-material/ShuffleRounded";
import LogoutOutlined from "@mui/icons-material/LogoutOutlined";
import { Shell } from "../_lib/shell";
import { Avatar, STYLES, avatarOptions } from "../_lib/avatar";
import { courseById, enrolledIds, lectureAt, progress, student } from "../_lib/data";

// Student profile. The avatar picker: pick a style, shuffle within it, keep one.
// Students can't upload a photo; that option is teacher-only and isn't shown here.
export default function ProfileView({ initialStyle = "notionists", initialRound = 0 }) {
  const [saved, setSaved] = useState(student.avatar);
  const [style, setStyle] = useState(initialStyle);
  const [round, setRound] = useState(initialRound);
  const options = useMemo(() => avatarOptions(style, round, student.email), [style, round]);
  const [picked, setPicked] = useState(() =>
    initialStyle === saved.style && initialRound === 0 ? saved : options[0],
  );

  const choose = (s) => {
    setStyle(s);
    setRound(0);
    setPicked(avatarOptions(s, 0, student.email)[0]);
  };
  const shuffle = () => {
    const r = round + 1;
    setRound(r);
    setPicked(avatarOptions(style, r, student.email)[0]);
  };
  const same = (a, b) => a.style === b.style && a.seed === b.seed && !!a.neutral === !!b.neutral && a.look === b.look;
  const changed = !same(picked, saved);

  const watched = enrolledIds.reduce((n, id) => n + (progress[id]?.done.length || 0), 0);
  const last = courseById(2);
  const lastLecture = lectureAt(last, progress[2].at.key);

  return (
    <Shell active="profile">
      <div className="a-profile">
        <div className="a-who">
          <Avatar avatar={saved} name={student.name} size={96} />
          <div>
            <h1 className="t-24">{student.name}</h1>
            <p>
              {student.email} · {student.role}
            </p>
          </div>
        </div>

        <section className="a-panel">
          <h2 className="t-16" style={{ fontWeight: 600, borderBottom: 0, paddingBottom: 0 }}>
            Avatar
          </h2>
          <div className="a-tabs" role="tablist" aria-label="Avatar style">
            {STYLES.map((s) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                className="a-tab"
                aria-selected={style === s.id}
                onClick={() => choose(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
          <div className="a-picker">
            <div className="a-picker-preview">
              <Avatar avatar={picked} name={student.name} size={96} />
              <p>{changed ? "Not saved yet" : "Your current avatar"}</p>
            </div>
            <div>
              <div className="a-options" role="radiogroup" aria-label="Avatar options">
                {options.map((o) => (
                  <button
                    key={o.seed}
                    type="button"
                    role="radio"
                    className="a-option"
                    aria-checked={same(o, picked)}
                    onClick={() => setPicked(o)}
                  >
                    <Avatar avatar={o} name={student.name} size={64} />
                  </button>
                ))}
              </div>
              <div className="a-picker-actions">
                <button type="button" className="a-btn a-btn-secondary" onClick={shuffle}>
                  <ShuffleRounded />
                  Shuffle
                </button>
                <button
                  type="button"
                  className="a-btn a-btn-primary"
                  disabled={!changed}
                  onClick={() => setSaved(picked)}
                >
                  Keep this one
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="a-panel">
          <h2 className="t-16" style={{ fontWeight: 600 }}>
            Account
          </h2>
          <dl className="a-dl" style={{ marginTop: 0 }}>
            <div>
              <dt>Name</dt>
              <dd>{student.name}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{student.email}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{student.joined}</dd>
            </div>
            <div>
              <dt>Password</dt>
              <dd>
                <Link href="#" className="a-link">
                  Change password
                </Link>
              </dd>
            </div>
          </dl>
        </section>

        <section className="a-panel">
          <h2 className="t-16" style={{ fontWeight: 600 }}>
            Learning
          </h2>
          <dl className="a-dl" style={{ marginTop: 0 }}>
            <div>
              <dt>Courses</dt>
              <dd>{enrolledIds.length} enrolled</dd>
            </div>
            <div>
              <dt>Lectures watched</dt>
              <dd>{watched}</dd>
            </div>
            <div>
              <dt>Last watched</dt>
              <dd>
                {lastLecture.title} · {progress[2].lastWatched}
              </dd>
            </div>
          </dl>
        </section>

        <div style={{ marginTop: 32 }}>
          <button type="button" className="a-btn a-btn-danger">
            <LogoutOutlined />
            Log out
          </button>
        </div>
      </div>
    </Shell>
  );
}
