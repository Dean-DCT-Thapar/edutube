"use client";

import React, { useEffect, useState, useMemo, useCallback } from "react";
import { notFound, useRouter, useSearchParams } from "next/navigation";
import frontendApi from '@/utils/frontendApiClient';
import toast from "react-hot-toast";
import StudentFrame from "../../component/StudentFrame";
import VideoDisplay from "@/app/component/VideoDisplay";
import { youtubeVideoId } from "@/utils/youtube";
import { courseLoadFailure, firstLectureHref } from "@/utils/courseContent";
import {
  PlayArrowRounded,
  MenuBookRounded,
  AccessTimeRounded,
  ExpandLessRounded,
  ExpandMoreRounded,
  VideoLibraryRounded,
  ArrowBackRounded,
  CheckCircleRounded,
} from "@mui/icons-material";
import Link from "next/link";

const CoursePage = ({ params }) => {
  const COURSE_SIDEBAR_COLLAPSED_KEY = "courseContentSidebarCollapsed";
  const router = useRouter();
  const searchParams = useSearchParams();
  const [courseData, setCourseData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [expandedChapters, setExpandedChapters] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    const mobile = window.innerWidth < 1024;
    if (mobile) return false;
    return localStorage.getItem(COURSE_SIDEBAR_COLLAPSED_KEY) !== "true";
  });
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === "undefined") return true;
    return window.innerWidth < 1024;
  });
  const [isReadyForTransitions, setIsReadyForTransitions] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [checkingEnrollment, setCheckingEnrollment] = useState(true);

  // Get URL parameters
  const courseId = React.use(params).id;
  const chapterNumber = searchParams.get("chapter");
  const lectureNumber = searchParams.get("lecture");

  // Fetch course data
  const fetchCourseData = useCallback(async () => {
    if (!courseId) return;

    setLoading(true);
    setError(null);

    try {
      const response = await frontendApi.get(`/api/courses/${courseId}`);
      setCourseData(response);

      // Auto-expand current chapter
      if (chapterNumber) {
        setExpandedChapters((prev) => ({
          ...prev,
          [parseInt(chapterNumber)]: true,
        }));
      }
    } catch (error) {
      console.error("Error fetching course data:", error);
      const failure = courseLoadFailure(error);
      setError(failure);
      if (failure === "failed") toast.error("Failed to load course data");
    } finally {
      setLoading(false);
    }
  }, [courseId, chapterNumber]);

  // Check enrollment status
  const checkEnrollmentStatus = useCallback(async () => {
    if (!courseId) return;

    setCheckingEnrollment(true);
    try {
      const token = localStorage.getItem("token");
      if (token) {
        const response = await frontendApi.checkEnrollment(courseId);
        setIsEnrolled(response.isEnrolled);
      } else {
        setIsEnrolled(false);
      }
    } catch (error) {
      console.error("Error checking enrollment:", error);
      setIsEnrolled(false);
    } finally {
      setCheckingEnrollment(false);
    }
  }, [courseId]);

  useEffect(() => {
    fetchCourseData();
    checkEnrollmentStatus();
  }, [fetchCourseData, checkEnrollmentStatus]);

  // Desktop/mobile parity with dashboard sidebar behavior.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const syncWithViewport = () => {
      const mobile = window.innerWidth < 1024;
      setIsMobile(mobile);

      if (mobile) {
        setSidebarOpen(false);
        return;
      }

      const storedCollapsed = localStorage.getItem(COURSE_SIDEBAR_COLLAPSED_KEY);
      setSidebarOpen(storedCollapsed !== "true");
    };

    syncWithViewport();
    requestAnimationFrame(() => setIsReadyForTransitions(true));
    window.addEventListener("resize", syncWithViewport);

    return () => window.removeEventListener("resize", syncWithViewport);
  }, []);

  // Persist desktop sidebar collapsed state.
  useEffect(() => {
    if (typeof window === "undefined" || isMobile) return;
    localStorage.setItem(COURSE_SIDEBAR_COLLAPSED_KEY, String(!sidebarOpen));
  }, [sidebarOpen, isMobile]);

  // Get current video details with description
  const videoDetails = useMemo(() => {
    if (!courseData || !chapterNumber || !lectureNumber) return null;

    const chapter = courseData.find(
      (ch) => ch.chapter_number === parseInt(chapterNumber)
    );
    if (!chapter) return null;

    const lecture = chapter.lectures.find(
      (lec) => lec.lecture_number === parseInt(lectureNumber)
    );
    if (!lecture) return null;

    return {
      id: lecture.lecture_id,
      title: lecture.lecture_title,
      description:
        lecture.description || "No description available for this lecture.",
      code: youtubeVideoId(lecture.lecture_path),
      chapter: chapter.chapter_name,
      duration: lecture.duration || "0:00",
      chapterNumber: chapter.chapter_number,
      lectureNumber: lecture.lecture_number,
    };
  }, [courseData, chapterNumber, lectureNumber]);

  // Auto-scroll to current lecture in sidebar
  useEffect(() => {
    if (videoDetails && chapterNumber && lectureNumber) {
      const lectureElement = document.getElementById(
        `lecture-${chapterNumber}-${lectureNumber}`
      );
      if (lectureElement) {
        lectureElement.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
    }
  }, [videoDetails, chapterNumber, lectureNumber]);

  // Toggle chapter expansion
  const toggleChapter = useCallback((chapterNum) => {
    setExpandedChapters((prev) => ({
      ...prev,
      [chapterNum]: !prev[chapterNum],
    }));
  }, []);

  // Get course overview
  const courseOverview = useMemo(() => {
    if (!courseData || courseData.length === 0) return null;

    const totalLectures = courseData.reduce(
      (acc, chapter) => acc + chapter.lectures.length,
      0
    );
    const totalDuration = courseData.reduce((acc, chapter) => {
      return (
        acc +
        chapter.lectures.reduce((chAcc, lecture) => {
          // Parse duration if available, otherwise default to 5 minutes
          if (lecture.duration) {
            // Parse duration in seconds or mm:ss format
            const duration = lecture.duration;
            if (typeof duration === 'number') {
              return chAcc + Math.floor(duration / 60); // Convert seconds to minutes
            } else if (typeof duration === 'string') {
              // Handle mm:ss format
              const parts = duration.split(':');
              if (parts.length === 2) {
                return chAcc + parseInt(parts[0]) + (parseInt(parts[1]) / 60);
              }
              // Handle just minutes
              return chAcc + parseInt(duration) || 5;
            }
          }
          return chAcc + 5; // Default 5 minutes per lecture
        }, 0)
      );
    }, 0);

    return {
      title: courseData[0]?.course_name || "Course",
      instructor: courseData[0]?.instructor_name || "Instructor",
      teacherId: courseData[0]?.teacher_id || null,
      totalChapters: courseData.length,
      totalLectures,
      totalDuration: `${Math.floor(totalDuration / 60)}h ${Math.floor(
        totalDuration % 60
      )}m`,
      description:
        courseData[0]?.description || "Course description not available.",
    };
  }, [courseData]);

  if (loading) {
    return (
      <StudentFrame>
        <div className="flex-1">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              {/* Loading skeleton */}
              <div className="animate-pulse space-y-6">
                <div className="bg-gray-200 h-8 w-2/3 rounded"></div>
                <div className="bg-gray-200 h-64 rounded-lg"></div>
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 bg-gray-200 h-96 rounded-lg"></div>
                  <div className="bg-gray-200 h-96 rounded-lg"></div>
                </div>
              </div>
            </div>
        </div>
      </StudentFrame>
    );
  }

  // No such course (404, or 400 for an id that isn't a number): the app's 404 page.
  if (error === "missing") notFound();

  if (error || !courseData) {
    return (
      <StudentFrame>
        <div className="flex-1">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="text-center py-12">
                <div className="text-red-400 text-4xl mb-4">⚠️</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Couldn&apos;t load this course
                </h3>
                <p className="text-gray-600 mb-6">
                  Check your connection and try again.
                </p>
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={fetchCourseData}
                    className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-primary-800 text-white hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200"
                  >
                    Try again
                  </button>
                  <Link
                    href="/browse"
                    className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200"
                  >
                    <ArrowBackRounded className="mr-2" />
                    Browse courses
                  </Link>
                </div>
              </div>
            </div>
        </div>
      </StudentFrame>
    );
  }

  // The course exists but has no chapters yet: nothing to play or list.
  if (courseData.length === 0) {
    return (
      <StudentFrame>
        <div className="flex-1">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
              <div className="text-center py-12">
                <VideoLibraryRounded className="text-4xl text-gray-400 mb-4" />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No lectures yet
                </h3>
                <p className="text-gray-600 mb-6">
                  This course has no lectures yet. Check back later.
                </p>
                <Link
                  href="/browse"
                  className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium rounded-lg bg-primary-800 text-white hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200"
                >
                  <ArrowBackRounded className="mr-2" />
                  Browse courses
                </Link>
              </div>
            </div>
        </div>
      </StudentFrame>
    );
  }

  const startHref = firstLectureHref(courseId, courseData);
  return (
    <StudentFrame fill>
      <div className="flex-1 flex flex-col min-h-0 relative">
          {/* Course Header */}
          <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4 flex-shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2 min-w-0">
                {/* Breadcrumb Navigation */}
                <nav className="flex items-center space-x-1 text-sm min-w-0">
                  <Link
                    href={`/course-overview/${courseId}`}
                    className="text-gray-500 hover:text-primary-700 transition-colors truncate max-w-[140px] sm:max-w-[240px]"
                    title={courseOverview?.title}
                  >
                    {courseOverview?.title}
                  </Link>
                  {videoDetails && (
                    <>
                      <span className="text-gray-400">/</span>
                      <span className="text-gray-900 font-medium truncate max-w-[150px] sm:max-w-[280px]" title={videoDetails.title}>
                        {videoDetails.title}
                      </span>
                    </>
                  )}
                </nav>
              </div>

              {/* Sidebar toggle */}
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className={`inline-flex items-center justify-center p-2 rounded-lg transition-colors ${
                  sidebarOpen
                    ? "text-primary-700 bg-primary-50 hover:bg-primary-100"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
                aria-label={sidebarOpen ? "Hide course content" : "Show course content"}
                title={sidebarOpen ? "Hide course content" : "Show course content"}
              >
                <MenuBookRounded />
              </button>
            </div>
          </div>

          {/* Main Content - Udemy-style Split Layout */}
          <div className="flex flex-1 min-h-0">
            {/* Left Side - Video and Description - Fully Scrollable */}
            <div className="flex-1 overflow-y-auto bg-white min-h-0">
              {videoDetails === undefined ? (
                <div className="flex flex-col items-center justify-center p-6 min-h-full">
                  <div className="w-full max-w-4xl mx-auto">
                    <div className="aspect-video bg-gray-200 animate-pulse rounded-lg mb-8"></div>
                    <div className="space-y-4">
                      <div className="h-8 bg-gray-200 rounded w-2/3 mx-auto animate-pulse"></div>
                      <div className="h-4 bg-gray-100 rounded w-1/2 mx-auto animate-pulse"></div>
                      <div className="h-4 bg-gray-100 rounded w-1/3 mx-auto animate-pulse"></div>
                    </div>
                  </div>
                </div>
              ) : videoDetails ? (
                <div className="pb-8">
                  {/* Video Section */}
                  <div className="bg-black p-4">
                    <div className="w-full max-w-5xl mx-auto">
                      <div className="aspect-video w-full bg-black rounded-lg overflow-hidden">
                        <VideoDisplay
                          lec_id={videoDetails.id}
                          heading={videoDetails.title}
                          video_code={videoDetails.code}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Lecture Information - Scrollable Content */}
                  <div className="p-6 min-h-96">
                    <div className="max-w-5xl mx-auto">
                      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-8">
                        <div className="flex-1 space-y-6">
                          <div className="flex items-center space-x-2 text-sm text-gray-500 mb-4">
                            <span className="bg-primary-100 text-primary-700 px-3 py-1 rounded-full text-xs font-medium">
                              Chapter {videoDetails.chapterNumber}
                            </span>
                            <span>•</span>
                            <span className="font-medium">
                              Lecture {videoDetails.lectureNumber}
                            </span>
                          </div>

                          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-6">
                            {videoDetails.title}
                          </h1>

                          <div className="prose prose-gray max-w-none">
                            <h3 className="text-lg font-semibold text-gray-900 mb-4">
                              About this lecture
                            </h3>
                            <div className="text-gray-700 leading-relaxed text-base bg-gray-50 p-4 rounded-lg">
                              {videoDetails.description}
                            </div>
                          </div>
                        </div>

                        {/* Navigation Controls */}
                        <div className="lg:ml-8 flex-shrink-0">
                          <div className="flex flex-row lg:flex-col space-x-3 lg:space-x-0 lg:space-y-3 sticky top-6">
                            {(() => {
                              // Find previous and next lectures
                              let prevLecture = null;
                              let nextLecture = null;

                              for (let i = 0; i < courseData.length; i++) {
                                const chapter = courseData[i];
                                for (
                                  let j = 0;
                                  j < chapter.lectures.length;
                                  j++
                                ) {
                                  const lecture = chapter.lectures[j];

                                  if (
                                    chapter.chapter_number ===
                                      parseInt(chapterNumber) &&
                                    lecture.lecture_number ===
                                      parseInt(lectureNumber)
                                  ) {
                                    // Found current lecture, get previous and next
                                    if (j > 0) {
                                      prevLecture = {
                                        ...chapter.lectures[j - 1],
                                        chapterNumber: chapter.chapter_number,
                                      };
                                    } else if (i > 0) {
                                      const prevChapter = courseData[i - 1];
                                      if (prevChapter.lectures.length > 0) {
                                        prevLecture = {
                                          ...prevChapter.lectures[
                                            prevChapter.lectures.length - 1
                                          ],
                                          chapterNumber:
                                            prevChapter.chapter_number,
                                        };
                                      }
                                    }

                                    if (j < chapter.lectures.length - 1) {
                                      nextLecture = {
                                        ...chapter.lectures[j + 1],
                                        chapterNumber: chapter.chapter_number,
                                      };
                                    } else if (i < courseData.length - 1) {
                                      const nextChapter = courseData[i + 1];
                                      if (nextChapter.lectures.length > 0) {
                                        nextLecture = {
                                          ...nextChapter.lectures[0],
                                          chapterNumber:
                                            nextChapter.chapter_number,
                                        };
                                      }
                                    }
                                    break;
                                  }
                                }
                              }

                              return (
                                <>
                                  {prevLecture && (
                                    <Link
                                      href={`/course_page/${courseId}?chapter=${prevLecture.chapterNumber}&lecture=${prevLecture.lecture_number}`}
                                      className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200 min-w-[100px]"
                                    >
                                      <ArrowBackRounded className="mr-2 text-sm" />
                                      Previous
                                    </Link>
                                  )}
                                  {nextLecture && (
                                    <Link
                                      href={`/course_page/${courseId}?chapter=${nextLecture.chapterNumber}&lecture=${nextLecture.lecture_number}`}
                                      className="inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-primary-600 border border-transparent rounded-lg hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200 min-w-[100px]"
                                    >
                                      Next
                                      <PlayArrowRounded className="ml-2 text-sm" />
                                    </Link>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* Course Overview */
                <div className="flex-1 overflow-y-auto p-6">
                  <div className="max-w-4xl mx-auto">
                    <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 lg:p-8">
                      <div className="text-center mb-8">
                        <div className="w-20 h-20 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                          <VideoLibraryRounded className="text-3xl text-primary-600" />
                        </div>
                        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 mb-2">
                          {courseOverview.title}
                        </h1>
                        <p className="text-lg text-gray-600">
                          by{" "}
                          {courseOverview.teacherId ? (
                            <Link
                              href={`/teacher/${courseOverview.teacherId}`}
                              className="text-primary-700 hover:text-primary-800 underline underline-offset-2"
                            >
                              {courseOverview.instructor}
                            </Link>
                          ) : (
                            courseOverview.instructor
                          )}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                        <div className="text-center p-4 bg-gray-50 rounded-lg">
                          <MenuBookRounded className="text-2xl text-primary-600 mb-2 mx-auto" />
                          <p className="text-sm font-medium text-gray-900">
                            {courseOverview.totalChapters}
                          </p>
                          <p className="text-xs text-gray-600">Chapters</p>
                        </div>
                        <div className="text-center p-4 bg-gray-50 rounded-lg">
                          <VideoLibraryRounded className="text-2xl text-primary-600 mb-2 mx-auto" />
                          <p className="text-sm font-medium text-gray-900">
                            {courseOverview.totalLectures}
                          </p>
                          <p className="text-xs text-gray-600">Lectures</p>
                        </div>
                        <div className="text-center p-4 bg-gray-50 rounded-lg">
                          <AccessTimeRounded className="text-2xl text-primary-600 mb-2 mx-auto" />
                          <p className="text-sm font-medium text-gray-900">
                            {courseOverview.totalDuration}
                          </p>
                          <p className="text-xs text-gray-600">Duration</p>
                        </div>
                      </div>

                      <div className="prose max-w-none">
                        <h3 className="text-lg font-semibold text-gray-900 mb-3">
                          About This Course
                        </h3>
                        <p className="text-gray-700 leading-relaxed">
                          {courseOverview.description}
                        </p>
                      </div>

                      <div className="mt-8 pt-6 border-t border-gray-200">
                        <p className="text-sm text-gray-600 mb-4">
                          Ready to start learning?
                        </p>
                        <button
                          onClick={() => {
                            if (startHref) router.push(startHref);
                          }}
                          disabled={!startHref}
                          className="disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center px-6 py-3 text-base font-medium rounded-lg bg-primary-800 text-white hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200"
                        >
                          <PlayArrowRounded className="mr-2" />
                          Start Course
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Right Side - Course Content Sidebar */}
            <div
              className={`
                bg-white border-l border-gray-200 flex flex-col overflow-hidden
                fixed lg:relative inset-y-0 right-0 z-40 lg:z-auto
                w-[88vw] max-w-sm sm:max-w-md
                ${sidebarOpen ? "lg:w-[360px]" : "lg:w-0 lg:border-l-0"}
                shadow-2xl lg:shadow-none
                ${sidebarOpen ? "" : "pointer-events-none"}
                transform ${isReadyForTransitions ? "transition-all duration-300 ease-in-out" : ""}
                ${sidebarOpen ? "translate-x-0 opacity-100" : "translate-x-full lg:translate-x-0 opacity-0 lg:opacity-100"}
                lg:translate-x-0
              `}
            >
                {/* Sidebar Header */}
                <div className="p-4 border-b border-gray-200 flex-shrink-0 bg-gray-50">
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-lg font-semibold text-gray-900">
                      Course Content
                    </h2>
                    <button
                      onClick={() => setSidebarOpen(false)}
                      className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-200 transition-all focus:outline-none lg:hidden"
                      aria-label="Close Sidebar"
                      title="Close course content"
                    >
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                {courseOverview && (
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex items-center space-x-2">
                      <VideoLibraryRounded className="text-xs" />
                      <span>
                        {courseOverview.totalChapters} Chapters •{" "}
                        {courseOverview.totalLectures} Lectures
                      </span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <AccessTimeRounded className="text-xs" />
                      <span>{courseOverview.totalDuration}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Independently Scrollable Content */}
              <div className="flex-1 min-h-0 overflow-y-auto">
                {courseData.map((chapter) => (
                  <div
                    key={`chapter-${chapter.chapter_number}`}
                    className="border-b border-gray-100 last:border-b-0"
                  >
                    <button
                      onClick={() => toggleChapter(chapter.chapter_number)}
                      className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors group"
                    >
                      <div className="flex-1">
                        <h3 className="font-medium text-gray-900 text-sm group-hover:text-primary-700 transition-colors">
                          <span className="text-primary-700 mr-1">
                            {chapter.chapter_number}.
                          </span>
                          {chapter.chapter_name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-1">
                          {chapter.lectures.length} lecture
                          {chapter.lectures.length !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {parseInt(chapterNumber) === chapter.chapter_number && (
                          <div className="w-2 h-2 bg-primary-600 rounded-full"></div>
                        )}
                        {expandedChapters[chapter.chapter_number] ? (
                          <ExpandLessRounded className="text-gray-400 group-hover:text-primary-600 transition-colors" />
                        ) : (
                          <ExpandMoreRounded className="text-gray-400 group-hover:text-primary-600 transition-colors" />
                        )}
                      </div>
                    </button>

                    {expandedChapters[chapter.chapter_number] && (
                      <div className="bg-gray-50">
                        {chapter.lectures.map((lecture) => {
                          const isActive =
                            parseInt(chapterNumber) ===
                              chapter.chapter_number &&
                            parseInt(lectureNumber) === lecture.lecture_number;
                          return (
                            <Link
                              key={`lecture-${chapter.chapter_number}-${lecture.lecture_number}`}
                              id={`lecture-${chapter.chapter_number}-${lecture.lecture_number}`}
                              href={`/course_page/${courseId}?chapter=${chapter.chapter_number}&lecture=${lecture.lecture_number}`}
                              className={`
                                block px-6 py-3 text-sm border-l-4 transition-all duration-200 group
                                ${
                                  isActive
                                    ? "border-primary-600 bg-primary-50 text-primary-800 shadow-sm"
                                    : "border-transparent hover:border-primary-300 hover:bg-white text-gray-700 hover:text-primary-700"
                                }
                              `}
                            >
                              <div className="flex items-center space-x-3">
                                {isActive ? (
                                  <div className="relative">
                                    <CheckCircleRounded className="text-primary-600 text-lg" />
                                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary-600 rounded-full animate-pulse"></div>
                                  </div>
                                ) : (
                                  <PlayArrowRounded className="text-gray-400 group-hover:text-primary-600 text-lg transition-colors" />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p
                                    className={`font-medium truncate ${
                                      isActive
                                        ? "text-primary-800"
                                        : "text-gray-800 group-hover:text-primary-700"
                                    }`}
                                  >
                                    <span className="text-gray-500 mr-2">
                                      {chapter.chapter_number}.{lecture.lecture_number}
                                    </span>
                                    {lecture.lecture_title}
                                  </p>
                                  {isActive && (
                                    <div className="mt-1">
                                      <span className="text-xs bg-primary-100 text-primary-700 px-2 py-0.5 rounded-full font-medium">
                                        Playing
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </Link>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Overlay for sidebar */}
          {sidebarOpen && (
            <div
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
            />
          )}
      </div>
    </StudentFrame>
  );
};

export default CoursePage;
