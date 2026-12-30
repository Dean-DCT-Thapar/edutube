import { youtubeVideoId } from '@/utils/youtube';
import CardLink from './CardLink';
import Thumb from './Thumb';
import { clock, lectureHref } from './cardText';
import { youtubeFrame } from './thumbSources';

/** A lecture of a course. `lecture`: title, chapter_number, lecture_number, duration, youtube_url, progress. */
export default function LectureCard({ courseInstanceId, courseCode, lecture, meta, status }) {
    const frame = youtubeFrame(youtubeVideoId(lecture.youtube_url));
    return (
        <CardLink
            href={lectureHref(courseInstanceId, lecture)}
            thumb={(
                <Thumb
                    sources={frame ? [frame] : []}
                    label={courseCode}
                    badge={clock(lecture.duration)}
                    percent={lecture.progress}
                />
            )}
            title={lecture.title}
            meta={meta}
            status={status}
        />
    );
}
