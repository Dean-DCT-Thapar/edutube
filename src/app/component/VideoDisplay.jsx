'use client';

import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from 'react';
import YouTube from 'react-youtube';
import { usePathname } from 'next/navigation';
import frontendApi from '@/utils/frontendApiClient';
import { isSignedOutError, verifyAuthOnce } from '@/utils/authStatus';
import { createWatchSaver, resumeSecond } from '@/utils/watchSaver';
import { lectureTracker, onLeave } from '@/lib/analytics';

/** YouTube IFrame API error codes (YT.PlayerError). */
function describeYouTubeError(code) {
  switch (code) {
    case 2:
      return 'Invalid request (bad video id or player parameters).';
    case 5:
      return 'HTML5 player error — often fixed by updating the browser, allowing third‑party cookies for youtube.com, or trying another network.';
    case 100:
      return 'Video unavailable or private.';
    case 101:
    case 150:
      return 'Playback is not allowed in embedded players for this video (owner restriction or policy), even if “embedding” looks enabled in Studio.';
    default:
      return 'Unknown player error.';
  }
}

/** A player method's number, or null when the player can't answer (being torn down). */
function readPlayer(player, method) {
  try {
    const value = player?.[method]?.();
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

/** YT.PlayerState values. */
const ENDED = 0;
const PLAYING = 1;
const PAUSED = 2;
const BUFFERING = 3;

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** How long to wait for the player to know the length before seeking anyway. */
const LENGTH_WAIT_MS = 5000;
const LENGTH_POLL_MS = 250;

function sendSave(payload, { keepalive }) {
  return frontendApi.post('/api/watch-history', payload, keepalive ? { keepalive: true } : {});
}

/**
 * The lecture player. Progress is saved by watchSaver (every SAVE_EVERY_MS while playing, at once
 * on pause, end, tab hidden or closed, lecture change and unmount); a lecture reopens at its saved
 * second (resumeSecond). Guests are not saved and their progress is not asked for.
 * Beside it, a tracker tells the visit recorder (lib/analytics.js) about plays; saving doesn't depend on it.
 */
const VideoDisplay = (props) => {
  const lectureId = props?.lec_id ?? null;
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const saverRef = useRef(null);
  if (saverRef.current === null) saverRef.current = createWatchSaver({ send: sendSave });
  const trackerRef = useRef(null);
  if (trackerRef.current === null) trackerRef.current = lectureTracker();
  const pathname = usePathname();
  const [viewer, setViewer] = useState('unknown'); // then 'user' or 'guest'
  const [readyLecture, setReadyLecture] = useState(null); // the lecture whose player is ready
  const [resume, setResume] = useState({ lectureId: null, second: 0 });
  const [playerError, setPlayerError] = useState(null);
  /** Set synchronously in onError so a pending seek skips before React re-renders. */
  const blockResumeSeekRef = useRef(false);
  const seekedRef = useRef(null); // the lecture already sought to its saved second

  const youtubeOpts = useMemo(() => {
    // IFrame API: `origin` must be the parent page origin (not youtube.com) or postMessage can fail.
    const origin =
      typeof window !== 'undefined' ? window.location.origin : undefined;
    return {
      height: '100%',
      width: '100%',
      host: 'https://www.youtube.com',
      playerVars: {
        rel: 0,
        autoplay: 0,
        modestbranding: 1,
        controls: 1,
        playsinline: 1,
        iv_load_policy: 3,
        enablejsapi: 1,
        ...(origin ? { origin } : {}),
      },
    };
  }, []);

  // Signed in or a guest: the same check the shell makes (shared when they mount together).
  useEffect(() => {
    let cancelled = false;
    verifyAuthOnce()
      .then(() => {
        if (!cancelled) setViewer('user');
      })
      .catch((error) => {
        if (cancelled) return;
        // A passing failure is not a guest: try, and stop at the first 401.
        setViewer(isSignedOutError(error) ? 'guest' : 'user');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (viewer === 'guest') saverRef.current.setSignedIn(false);
  }, [viewer]);

  /** Reads where the player is into the saver (only a real position, never a torn-down 0). */
  const notePosition = useCallback(() => {
    const player = playerRef.current;
    const second = readPlayer(player, 'getCurrentTime');
    if (second !== null && second > 0) {
      const length = readPlayer(player, 'getDuration');
      saverRef.current.observe(second, length);
      trackerRef.current.observe(second, length);
    }
  }, []);

  // One lecture at a time. When it changes (Next, Previous, a playlist link) or the player goes
  // away, the old lecture is saved where it was. A layout effect, so the old player can still be
  // read (it is torn down right after); if it can't, the last poll's second is used.
  useBrowserLayoutEffect(() => {
    const saver = saverRef.current;
    saver.setLecture(lectureId);
    return () => {
      notePosition();
      playerRef.current = null;
      saver.flush('change');
    };
  }, [lectureId, notePosition]);

  // The same for the visit recorder. After the effect above, whose cleanup reads the old player.
  useBrowserLayoutEffect(() => {
    const tracker = trackerRef.current;
    tracker.open(lectureId, pathname);
    const off = onLeave(() => {
      notePosition();
      tracker.leave();
    });
    return () => {
      off?.();
      tracker.leave();
    };
  }, [lectureId, pathname, notePosition]);

  // The poll: where the player is, once a second; saves every SAVE_EVERY_MS while playing.
  useEffect(() => {
    const timer = setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      const second = readPlayer(player, 'getCurrentTime');
      const length = readPlayer(player, 'getDuration');
      saverRef.current.tick(second, length);
      trackerRef.current.tick(second, length);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Tab hidden or page closed: save now, in a request that outlives the page.
  useEffect(() => {
    const flush = (reason) => {
      notePosition();
      saverRef.current.flush(reason, { keepalive: true });
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush('hidden');
    };
    const onPageHide = () => flush('pagehide');
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [notePosition]);

  // The saved second of this lecture (signed in only).
  useEffect(() => {
    if (viewer !== 'user' || !lectureId) return undefined;
    let cancelled = false;
    frontendApi
      .get(`/api/watch-history/getVideoProgress/${encodeURIComponent(lectureId)}`)
      .then((response) => {
        if (!cancelled) setResume({ lectureId, second: Number(response?.current_time) || 0 });
      })
      .catch((error) => {
        if (cancelled) return;
        if (error?.status === 401) setViewer('guest');
        setResume({ lectureId, second: 0 });
      });
    return () => {
      cancelled = true;
    };
  }, [viewer, lectureId]);

  // Reset the player state when switching videos.
  useEffect(() => {
    setPlayerError(null);
    setReadyLecture(null);
    blockResumeSeekRef.current = false;
    seekedRef.current = null;
  }, [props?.video_code, lectureId]);

  // Seek to the saved second once the player is ready (not after an embed error: the player may
  // be torn down). The length decides the "last part" rule, so wait briefly for the player to know it.
  useEffect(() => {
    if (playerError || readyLecture === null || readyLecture !== lectureId) return undefined;
    if (resume.lectureId !== lectureId || seekedRef.current === lectureId) return undefined;
    const player = playerRef.current;
    if (!player) return undefined;

    let timer = null;
    const startedAt = Date.now();
    const attempt = () => {
      if (blockResumeSeekRef.current || playerRef.current !== player) return;
      const length = readPlayer(player, 'getDuration') ?? 0;
      if (length <= 0 && Date.now() - startedAt < LENGTH_WAIT_MS) {
        timer = setTimeout(attempt, LENGTH_POLL_MS);
        return;
      }
      seekedRef.current = lectureId;
      const second = resumeSecond(resume.second, length);
      if (second <= 0) return;
      try {
        player.seekTo(second, true);
      } catch (error) {
        console.error('Error seeking to resume position:', error);
      }
    };
    attempt();
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [readyLecture, lectureId, resume, playerError]);

  // Hooks must run unconditionally (avoid React #418 hydration errors).
  if (!props?.video_code) {
    return (
      <div className="flex flex-col gap-5 w-full h-full">
        <div className="text-red-600">
          Error: Video cannot be loaded. Missing required data.
        </div>
      </div>
    );
  }

  const onPlayerReady = (event) => {
    const playerInstance = event?.target;
    // Verify the player has the methods the saver and the resume need.
    if (!playerInstance ||
        typeof playerInstance.getCurrentTime !== 'function' ||
        typeof playerInstance.getDuration !== 'function' ||
        typeof playerInstance.seekTo !== 'function') {
      console.error('Player instance missing required methods');
      return;
    }

    try {
      // iframe allow list; parent Permissions-Policy must delegate to YouTube (see next.config.mjs).
      const iframe = typeof playerInstance.getIframe === 'function' ? playerInstance.getIframe() : null;
      if (iframe) {
        iframe.setAttribute(
          'allow',
          'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen'
        );
        iframe.setAttribute('allowfullscreen', 'true');
      }
    } catch (error) {
      console.error('Error in onPlayerReady:', error);
    }

    playerRef.current = playerInstance;
    setReadyLecture(lectureId);
  };

  const onPlayerStateChange = (event) => {
    const player = event?.target;
    // A late event from a player that was already replaced is not about this lecture.
    if (!player || player !== playerRef.current) return;
    const saver = saverRef.current;
    const second = readPlayer(player, 'getCurrentTime');
    const length = readPlayer(player, 'getDuration');
    const tracker = trackerRef.current;
    if (event.data === PLAYING) {
      saver.play(second, length);
      tracker.play(second, length);
    } else if (event.data === PAUSED) {
      saver.pause(second, length);
      tracker.pause(second, length);
    } else if (event.data === ENDED) {
      saver.end(length);
      tracker.end(length);
    } else if (event.data === BUFFERING) {
      tracker.stall();
    }
  };

  return (
    <div ref={containerRef} className="w-full h-full">
      <div className="w-full h-full">
        {props.video_code ? (
          <>
            {!playerError ? (
              <YouTube 
                key={`video-${props.video_code}-${props.lec_id || 'no-id'}`}
                videoId={props.video_code}
                opts={youtubeOpts}
                onReady={onPlayerReady}
                onError={(error) => {
                  const code = error?.data;
                  console.error('YouTube player error:', code, error);
                  blockResumeSeekRef.current = true;
                  // Save where it was before the player goes.
                  notePosition();
                  saverRef.current.flush('error');
                  trackerRef.current.fail();
                  playerRef.current = null;
                  setReadyLecture(null);
                  setPlayerError(typeof code === 'number' ? code : 'embed-error');
                }}
                onStateChange={onPlayerStateChange}
                style={{
                  width: '100%',
                  height: '100%'
                }}
                className="w-full h-full"
              />
            ) : (
              <div className="w-full h-full bg-gray-100 border border-gray-200 rounded-lg flex items-center justify-center p-4 sm:p-6">
                <div className="max-w-xl text-center space-y-3">
                  <h3 className="text-base sm:text-lg font-semibold text-gray-900">
                    {typeof playerError === 'number' && (playerError === 101 || playerError === 150)
                      ? 'This video cannot be played in an embedded player'
                      : 'YouTube could not start playback in the embedded player'}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {typeof playerError === 'number'
                      ? describeYouTubeError(playerError)
                      : 'Try opening the video on YouTube, then use “Try again” here. If you use strict privacy / another browser, allow third‑party content for youtube.com or try Chrome for this page.'}
                  </p>
                  {typeof playerError === 'number' && (
                    <p className="text-xs text-gray-500">YouTube error code: {playerError}</p>
                  )}
                  <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 justify-center">
                    <a
                      href={`https://www.youtube.com/watch?v=${props.video_code}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium hover:bg-primary-700 transition-colors"
                    >
                      Open Video on YouTube
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        blockResumeSeekRef.current = false;
                        setPlayerError(null);
                      }}
                      className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 text-sm font-medium hover:bg-gray-50 transition-colors"
                    >
                      Try Embed Again
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="w-full h-full bg-gray-200 flex items-center justify-center rounded-lg">
            <p className="text-gray-600">No video available</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoDisplay;

