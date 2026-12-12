import WatchView from "./WatchView";

// /mockups-a/course_page/2?l=2.2 — the lecture page (the live route is /course_page/[id]).
export default async function LectureMockup({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  return <WatchView id={id} lectureKey={typeof sp?.l === "string" ? sp.l : null} />;
}
