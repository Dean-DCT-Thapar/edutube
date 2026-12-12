import { notFound } from "next/navigation";
import { courseById } from "../../../_lib/data";
import CourseEditView from "./CourseEditView";

const STATES = ["default", "crop", "custom"];

// /mockups-a/admin/courses/2?thumb=default|crop|custom shows each step of the thumbnail upload.
export default async function AdminCourseMockup({ params, searchParams }) {
  const { id } = await params;
  const sp = await searchParams;
  const course = courseById(id);
  if (!course) notFound();
  const thumb = STATES.includes(sp?.thumb) ? sp.thumb : "default";
  return <CourseEditView courseId={course.id} initialThumb={thumb} />;
}
