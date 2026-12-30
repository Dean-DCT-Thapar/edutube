// Which pictures a thumbnail tries, best first. When none loads, the course-code tile shows.

/** YouTube's own 16:9 frame of a video. */
export function youtubeFrame(videoId) {
    return videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(videoId)}/mqdefault.jpg` : null;
}

/** A course's picture: the uploaded one (when it has a version), then its first video's frame. */
export function courseThumbSources({ courseTemplateId, thumbnailVersion, firstVideoId }) {
    const uploaded = courseTemplateId && Number(thumbnailVersion) > 0
        ? `/api/course-thumbnails/${encodeURIComponent(courseTemplateId)}?v=${encodeURIComponent(thumbnailVersion)}`
        : null;
    return [uploaded, youtubeFrame(firstVideoId)].filter(Boolean);
}

/**
 * For a missing video YouTube sends a 120px grey picture, which the browser shows like any other.
 * A real mqdefault frame is 320px wide.
 */
export function isMissingFrame(src, naturalWidth) {
    return src.startsWith('https://i.ytimg.com/') && naturalWidth <= 120;
}
