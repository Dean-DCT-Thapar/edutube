import Thumb from './Thumb';
import { courseThumbSources } from './thumbSources';

/** A course's picture: the uploaded thumbnail, its first video's frame, or a tile with its code. */
export default function CourseThumb({ courseTemplateId, thumbnailVersion, firstVideoId, courseCode, percent }) {
    return (
        <Thumb
            sources={courseThumbSources({ courseTemplateId, thumbnailVersion, firstVideoId })}
            label={courseCode}
            percent={percent}
        />
    );
}
