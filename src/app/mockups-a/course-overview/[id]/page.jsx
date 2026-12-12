import CourseView from "./CourseView";

export default async function CourseOverviewMockup({ params }) {
  const { id } = await params;
  return <CourseView id={id} />;
}
