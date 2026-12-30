import CardLink from './CardLink';
import CourseThumb from './CourseThumb';
import { courseHref, courseMeta, coursePercent } from './cardText';

/** A course, as /api/my-courses lists it. */
export default function CourseCard({ course }) {
    return (
        <CardLink
            href={courseHref(course.id)}
            // Only the code until course thumbnails ship; CourseThumb already takes the rest.
            thumb={<CourseThumb courseCode={course.course_code} percent={coursePercent(course)} />}
            title={course.course_name}
            meta={courseMeta(course)}
        />
    );
}
