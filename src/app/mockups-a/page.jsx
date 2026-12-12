import Link from "next/link";

// Index of the direction A mockups. Static, made-up data; nothing here talks to the backend.
const VIEWS = [
  ["/mockups-a/dashboard", "Home", "Continue watching, your courses, new lectures"],
  ["/mockups-a/browse", "Browse", "Department chips, sort, filters (?q=sql, ?filters=open, ?q=zzz for empty)"],
  ["/mockups-a/course-overview/2", "Course overview", "Enrolled, part-watched (also /1, /7 not enrolled, /6 no lectures)"],
  ["/mockups-a/course_page/2?l=2.2", "Lecture page", "Player, byline, playlist"],
  ["/mockups-a/profile", "Profile", "Avatar picker: Initials, Lorelei, Notionists, shuffle (?style=lorelei&round=1)"],
  ["/mockups-a/admin/courses/2", "Admin: edit course", "Thumbnail upload and 16:9 crop (?thumb=crop, ?thumb=custom)"],
];

export default function MockupsAIndex() {
  return (
    <div style={{ maxWidth: 640, margin: "0 auto", padding: "48px 24px" }}>
      <h1 className="t-24">EduTube redesign, direction A</h1>
      <p className="muted" style={{ marginTop: 6 }}>
        Student screens and the admin course page. Add ?theme=dark or ?theme=light to any page, and
        ?side=rail or ?side=full to set the sidebar (the toggle remembers it per browser).
      </p>
      <dl className="a-dl" style={{ marginTop: 24 }}>
        {VIEWS.map(([href, name, note]) => (
          <div key={href} style={{ flexDirection: "column", gap: 2 }}>
            <dt>
              <Link href={href} className="a-link" style={{ fontSize: 14 }}>
                {name}
              </Link>
            </dt>
            <dd style={{ textAlign: "left", fontWeight: 400 }} className="muted">
              {note}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
