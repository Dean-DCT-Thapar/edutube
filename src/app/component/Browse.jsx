"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import frontendApi from '@/utils/frontendApiClient';
import SearchCard from "./SearchCard";
import SearchBox from "./SearchBox";
import Link from "next/link";
import toast from "react-hot-toast";
import { 
  SearchRounded, 
  FilterListRounded, 
  SchoolRounded,
  VideoLibraryRounded,
  PersonRounded,
  ClearRounded,
  TuneRounded,
  ExpandMoreRounded,
  ExpandLessRounded,
  PlayLessonRounded,
  SortRounded
} from "@mui/icons-material";

const SEARCH_STATE_STORAGE_KEY = 'edutube:browse-search-state:v1';
const SEARCH_STATE_TTL_MS = 2 * 60 * 1000;

const SEARCH_TYPES = {
  all: { label: 'All', icon: SearchRounded },
  courses: { label: 'Courses', icon: SchoolRounded },
  lectures: { label: 'Lectures', icon: PlayLessonRounded },
  teachers: { label: 'Teachers', icon: PersonRounded }
};

const SORT_OPTIONS = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'name', label: 'Name' },
  { value: 'date', label: 'Date' }
];

const hasTeacherCourses = (teacher) => {
  const count = teacher?.course_count ?? teacher?.courseCount ?? teacher?.courses_count;
  return typeof count === 'number' ? count > 0 : true;
};

const normalizeTeacherResults = (payload) => {
  const teachers = (payload?.teachers || []).filter(hasTeacherCourses);
  const courses = payload?.courses || [];
  const lectures = payload?.lectures || [];

  return {
    ...payload,
    teachers,
    totalCount: teachers.length + courses.length + lectures.length
  };
};

export default function Browse({ initialQuery = '' }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState("all");
  const [results, setResults] = useState({
    teachers: [],
    courses: [],
    lectures: [],
    totalCount: 0,
    hasMore: false,
    page: 1,
    limit: 10
  });
  const [allCourses, setAllCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [searchInitiated, setSearchInitiated] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    courseCode: '',
    teacherName: '',
    chapterName: '',
    tags: '',
    isActive: true
  });
  const [sortBy, setSortBy] = useState('relevance');
  const [sortOrder, setSortOrder] = useState('desc');
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [userRole, setUserRole] = useState(null);
  
  const searchInputRef = useRef(null);
  const debounceRef = useRef(null);
  const hasHydratedStateRef = useRef(false);

  const dismissMobileKeyboard = useCallback(() => {
    if (typeof document === 'undefined') return;
    const active = document.activeElement;
    if (active && typeof active.blur === 'function') {
      active.blur();
    }
  }, []);

  const persistSearchState = useCallback((scrollYOverride) => {
    if (typeof window === 'undefined') return;
    try {
      const payload = {
        savedAt: Date.now(),
        searchQuery,
        searchType,
        results,
        searchInitiated,
        filters,
        sortBy,
        sortOrder,
        scrollY: typeof scrollYOverride === 'number' ? scrollYOverride : window.scrollY
      };
      sessionStorage.setItem(SEARCH_STATE_STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      // Ignore storage failures safely.
    }
  }, [searchQuery, searchType, results, searchInitiated, filters, sortBy, sortOrder]);

  // Restore previous search state when user navigates back to browse/search page.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const rawState = sessionStorage.getItem(SEARCH_STATE_STORAGE_KEY);
      if (!rawState) {
        hasHydratedStateRef.current = true;
        return;
      }

      const parsed = JSON.parse(rawState);
      if (!parsed?.savedAt || (Date.now() - parsed.savedAt) > SEARCH_STATE_TTL_MS) {
        sessionStorage.removeItem(SEARCH_STATE_STORAGE_KEY);
        hasHydratedStateRef.current = true;
        return;
      }
      setSearchQuery(parsed.searchQuery || "");
      setSearchType(parsed.searchType || "all");
      setResults(parsed.results || {
        teachers: [],
        courses: [],
        lectures: [],
        totalCount: 0,
        hasMore: false,
        page: 1,
        limit: 10
      });
      setSearchInitiated(Boolean(parsed.searchInitiated));
      setFilters(parsed.filters || {
        courseCode: '',
        teacherName: '',
        chapterName: '',
        tags: '',
        isActive: true
      });
      setSortBy(parsed.sortBy || 'relevance');
      setSortOrder(parsed.sortOrder || 'desc');

      const restoredScrollY = typeof parsed.scrollY === 'number' ? parsed.scrollY : 0;
      requestAnimationFrame(() => {
        window.scrollTo(0, restoredScrollY);
      });
    } catch (error) {
      // Ignore malformed state and continue with defaults.
    } finally {
      hasHydratedStateRef.current = true;
    }
  }, []);

  // Persist state whenever search-related values change after initial hydration.
  useEffect(() => {
    if (!hasHydratedStateRef.current) return;
    persistSearchState();
  }, [persistSearchState]);

  // Check authentication and get user role
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await frontendApi.verifyAuth();
        setUserRole(response.role);
      } catch (error) {
        console.error('Auth error:', error);
        setUserRole('guest'); // Allow browsing as guest
      }
    };

    checkAuth();
  }, []);

  // Load all available courses on component mount
  useEffect(() => {
    loadAllCourses();
  }, []);

  // A search from the top bar (/browse?q=...) runs here.
  useEffect(() => {
    const query = initialQuery.trim();
    if (!query) return;
    setSearchQuery(query);
    setSearchType('all');
    handleAdvancedSearch(query, 'all');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialQuery]);

  const loadAllCourses = async () => {
    setInitialLoading(true);
    try {
      const courses = await frontendApi.get(`/api/courses/browse`);
      setAllCourses(courses || []);
    } catch (error) {
      console.error("Error fetching courses:", error);
      setAllCourses([]);
    } finally {
      setInitialLoading(false);
    }
  };

  // Debounced suggestions for search input
  const fetchSuggestions = useCallback(async (query) => {
    if (query.length < 2) {
      setSuggestions([]);
      return;
    }

    try {
      const response = await frontendApi.get(`/api/quick-search?q=${encodeURIComponent(query)}&limit=8`);
      const filteredSuggestions = (response.suggestions || []).filter((suggestion) => {
        if (suggestion.type !== 'teacher') return true;
        return hasTeacherCourses(suggestion);
      });
      setSuggestions(filteredSuggestions);
    } catch (error) {
      console.error('Suggestions error:', error);
      setSuggestions([]);
    }
  }, []);

  // Handle input change with debouncing
  const handleInputChange = (value) => {
    setSearchQuery(value);
    
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      fetchSuggestions(value);
    }, 300);
  };

  // Advanced search using PostgreSQL FTS
  const handleAdvancedSearch = async (query = searchQuery, type = searchType, 
                                    currentFilters = filters, currentSortBy = sortBy, 
                                    currentSortOrder = sortOrder, page = 1, replace = true) => {
    // Check if we have any search criteria
    const hasQuery = query.trim();
    const hasFilters = currentFilters.courseCode || currentFilters.teacherName || currentFilters.chapterName || currentFilters.tags;
    
    if (!hasQuery && !hasFilters) {
      if (searchInitiated) {
        // Clear search and show all courses
        setSearchInitiated(false);
        setResults({
          teachers: [],
          courses: [],
          lectures: [],
          totalCount: 0,
          hasMore: false,
          page: 1,
          limit: 10
        });
      }
      return;
    }

    setIsLoading(page === 1);
    setSearchInitiated(true);

    try {
      // Use cookie-based authentication - try advanced search first, fall back to basic search for guests
      try {
        const response = await frontendApi.post('/api/advanced-search', {
          query: query.trim(),
          type,
          page,
          limit: 12,
          filters: currentFilters,
          sortBy: currentSortBy,
          sortOrder: currentSortOrder
        });

        if (replace || page === 1) {
          setResults(normalizeTeacherResults(response));
        } else {
          const normalized = normalizeTeacherResults(response);
          // Append results for pagination
          setResults(prev => ({
            ...normalized,
            teachers: [...prev.teachers, ...normalized.teachers],
            courses: [...prev.courses, ...normalized.courses],
            lectures: [...prev.lectures, ...normalized.lectures],
            totalCount:
              [...prev.teachers, ...normalized.teachers].length +
              [...prev.courses, ...normalized.courses].length +
              [...prev.lectures, ...normalized.lectures].length
          }));
        }
      } catch (authError) {
        if (authError.response?.status === 401) {
          // For guest users or authentication issues, fall back to basic search
          return handleBasicSearch(query, type);
        }
        throw authError; // Re-throw non-auth errors
      }

      setShowSuggestions(false);
    } catch (error) {
      console.error('Search error:', error);
      if (error.response?.status === 401 || error.response?.status === 403) {
        // Fallback to basic search for unauthenticated users
        handleBasicSearch(query, type);
      } else {
        toast.error(error.response?.data?.message || 'Search failed');
        setResults({
          teachers: [],
          courses: [],
          lectures: [],
          totalCount: 0,
          hasMore: false,
          page: 1,
          limit: 10
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Fallback basic search for guests
  const handleBasicSearch = async (query, type) => {
    try {
      const params = new URLSearchParams();
      if (query) params.set('q', query);
      if (type && type !== 'all') params.set('type', type);

      const response = await frontendApi.get(`/api/search?${params.toString()}`);
      
      // Transform legacy response to new format
      const transformedResults = {
        teachers: response.filter(r => r.type === 'teacher').filter(hasTeacherCourses),
        courses: response.filter(r => r.type === 'course'),
        lectures: response.filter(r => r.type === 'lecture'),
        totalCount: 0,
        hasMore: false,
        page: 1,
        limit: response.length
      };
      transformedResults.totalCount =
        transformedResults.teachers.length +
        transformedResults.courses.length +
        transformedResults.lectures.length;
      
      setResults(transformedResults);
      setShowSuggestions(false);
    } catch (error) {
      console.error("Error with basic search:", error);
      toast.error('Search failed');
      setResults({
        teachers: [],
        courses: [],
        lectures: [],
        totalCount: 0,
        hasMore: false,
        page: 1,
        limit: 10
      });
    }
  };

  // Load more results
  const handleLoadMore = () => {
    if (results.hasMore && !isLoading) {
      handleAdvancedSearch(searchQuery, searchType, filters, sortBy, sortOrder, results.page + 1, false);
    }
  };

  // Handle suggestion click
  const handleSuggestionClick = (suggestion) => {
    dismissMobileKeyboard();
    setSearchQuery(suggestion.title);
    const newType = suggestion.type === 'course' ? 'courses' : 
                   suggestion.type === 'teacher' ? 'teachers' : 
                   suggestion.type === 'lecture' ? 'lectures' : 'all';
    setSearchType(newType);
    setShowSuggestions(false);
    handleAdvancedSearch(suggestion.title, newType);
  };

  const handleResultNavigation = () => {
    persistSearchState();
  };

  // Clear search and filters
  const clearSearch = () => {
    setSearchQuery("");
    setResults({
      teachers: [],
      courses: [],
      lectures: [],
      totalCount: 0,
      hasMore: false,
      page: 1,
      limit: 10
    });
    setSearchInitiated(false);
    setSearchType("all");
    setFilters({
      courseCode: '',
      teacherName: '',
      chapterName: '',
      tags: '',
      isActive: true
    });
    setSortBy('relevance');
    setSortOrder('desc');
    setSuggestions([]);
    setShowSuggestions(false);
  };

  // Clear filters only
  const clearFilters = () => {
    setFilters({
      courseCode: '',
      teacherName: '',
      chapterName: '',
      tags: '',
      isActive: true
    });
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      dismissMobileKeyboard();
      handleAdvancedSearch();
    }
  };

  // Navigate to result details
  const handleResultClick = (result) => {
    switch (result.type) {
      case 'course':
        return `/course-overview/${result.id}`;
      case 'lecture':
        return `/course_page/${result.course_instance_id}?chapter=${result.chapter_number}&lecture=${result.lecture_number}`;
      case 'teacher':
        return `/teacher/${result.id}`;
      default:
        return '#';
    }
  };

  // Render search results by type
  const renderResults = () => {
    const hasResults = results.totalCount > 0;
    
    if (!hasResults) {
      return (
        <div className="text-center py-12">
          <SearchRounded className="text-6xl text-gray-300 mb-4 mx-auto" />
          <p className="text-gray-500 text-lg">No results found</p>
          <p className="text-gray-400 mb-6">Try adjusting your search terms or filters</p>
          <button
            onClick={clearFilters}
            className="px-4 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-all duration-200"
          >
            Clear Filters
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-8">
        {/* Results Summary */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-900">
            {results.totalCount} {results.totalCount === 1 ? 'result' : 'results'} found
            {searchQuery && ` for "${searchQuery}"`}
          </h2>
        </div>

        {/* Courses Results */}
        {results.courses.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <SchoolRounded className="mr-2" />
              Courses ({results.courses.length})
            </h3>
            <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
              {results.courses.map((course) => (
                <Link 
                  key={course.id} 
                  href={handleResultClick(course)}
                  onClick={handleResultNavigation}
                  className="block"
                >
                  <SearchCard 
                    main_title={course.course_name} 
                    subtitle1={`by ${course.teacher_name}`} 
                    subtitle2={course.course_code && `Course Code: ${course.course_code}`}
                    description={course.description}
                    type="course" 
                    subtitle3="course"
                    chaptersCount={course.chapter_count}
                    lecturesCount={course.lecture_count}
                    enrollmentCount={course.enrollment_count}
                    isActive={course.is_active}
                  />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Lectures Results */}
        {results.lectures.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <PlayLessonRounded className="mr-2" />
              Lectures ({results.lectures.length})
            </h3>
            <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
              {results.lectures.map((lecture) => (
                <Link 
                  key={lecture.id} 
                  href={handleResultClick(lecture)}
                  onClick={handleResultNavigation}
                  className="block"
                >
                  <SearchCard 
                    main_title={lecture.title} 
                    subtitle1={`${lecture.course_name} (${lecture.course_code})`} 
                    subtitle2={`Chapter ${lecture.chapter_number}: ${lecture.chapter_name}`}
                    subtitle3={`Lecture ${lecture.lecture_number} • by ${lecture.teacher_name}`}
                    description={lecture.description}
                    type="lecture" 
                    duration={lecture.duration}
                    watchCount={lecture.watch_count}
                    tags={lecture.tags}
                  />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Teachers Results */}
        {results.teachers.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <PersonRounded className="mr-2" />
              Teachers ({results.teachers.length})
            </h3>
            <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
              {results.teachers.map((teacher) => (
                <Link 
                  key={teacher.id} 
                  href={`/teacher/${teacher.id}`}
                  onClick={handleResultNavigation}
                  className="block"
                >
                  <SearchCard 
                    main_title={teacher.name} 
                    subtitle1={teacher.email}
                    subtitle2={`${teacher.course_count} courses • ${teacher.total_students} students`}
                    type="teacher" 
                    subtitle3="teacher" 
                  />
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Load More Button */}
        {results.hasMore && (
          <div className="flex justify-center">
            <button
              onClick={handleLoadMore}
              disabled={isLoading}
              className="px-6 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200 disabled:opacity-50"
            >
              {isLoading ? 'Loading...' : 'Load More Results'}
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
      {/* Header - Mobile responsive */}
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Browse Courses</h1>
        <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
          Discover and preview all available courses. You can watch lectures without enrolling - 
          enrollment just saves courses to your dashboard!
        </p>
      </div>

      {/* Advanced Search Section - Mobile responsive */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-3 sm:p-6 mb-6 sm:mb-8">
        {/* Main Search Bar - Mobile responsive */}
        <div className="relative mb-4">
          <div className="relative">
            <SearchRounded className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400 text-lg sm:text-xl" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={handleKeyPress}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              placeholder="Search for courses, teachers, lectures..."
              className="w-full pl-10 sm:pl-12 pr-28 sm:pr-32 py-2.5 sm:py-4 border border-gray-300 rounded-xl text-sm sm:text-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all duration-200"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-[76px] sm:right-[88px] top-1/2 transform -translate-y-1/2 p-1 rounded-full text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                aria-label="Clear search"
                title="Clear search"
              >
                <ClearRounded className="text-base sm:text-lg" />
              </button>
            )}
            <button
              onClick={() => {
                dismissMobileKeyboard();
                handleAdvancedSearch();
              }}
              disabled={isLoading}
              className="absolute right-1.5 sm:right-3 top-1/2 transform -translate-y-1/2 px-2.5 sm:px-4 py-1.5 sm:py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200 disabled:opacity-50 text-xs sm:text-sm"
            >
              {isLoading ? 'Searching...' : 'Search'}
            </button>
          </div>

          {/* Suggestions Dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-full left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-50 mt-1">
              {suggestions.map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center space-x-3 border-b border-gray-100 last:border-b-0"
                >
                  {suggestion.type === 'teacher' && <PersonRounded className="text-gray-400" />}
                  {suggestion.type === 'course' && <SchoolRounded className="text-gray-400" />}
                  {suggestion.type === 'lecture' && <PlayLessonRounded className="text-gray-400" />}
                  <div>
                    <div className="font-medium text-gray-900">{suggestion.title}</div>
                    <div className="text-sm text-gray-500">{suggestion.subtitle}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search Controls - Mobile responsive */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-0">
          {/* Show search type tabs only after user has searched */}
          {searchInitiated && (
            <div className="overflow-x-auto">
              <div className="flex space-x-1 bg-gray-100 rounded-lg p-1 min-w-max">
                {Object.entries(SEARCH_TYPES).map(([key, config]) => {
                  const Icon = config.icon;
                  const isActive = searchType === key;

                  return (
                    <button
                      key={key}
                      onClick={() => {
                        setSearchType(key);
                        if (searchQuery) {
                          handleAdvancedSearch(searchQuery, key);
                        }
                      }}
                      className={`flex items-center space-x-2 px-3 sm:px-4 py-2 rounded-md text-xs sm:text-sm font-medium transition-all duration-200 whitespace-nowrap ${
                        isActive 
                          ? 'bg-white text-primary-600 shadow-sm' 
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Icon className="text-base" />
                      <span className="text-xs uppercase tracking-tight font-medium">{config.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3 sm:space-x-0" />
        </div>

        {/* Filters/sort are temporarily disabled */}
        {false && showFilters && (
          <div className="bg-gray-50 rounded-lg p-4 sm:p-6 mt-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-2 sm:space-y-0">
              <h3 className="text-base sm:text-lg font-semibold text-gray-900">Advanced Filters</h3>
              <button
                onClick={clearFilters}
                className="flex items-center justify-center space-x-1 text-sm text-gray-500 hover:text-gray-700 self-start sm:self-auto"
              >
                <ClearRounded className="text-sm" />
                <span>Clear all</span>
              </button>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Course Code</label>
                <input
                  type="text"
                  value={filters.courseCode}
                  onChange={(e) => setFilters(prev => ({ ...prev, courseCode: e.target.value }))}
                  placeholder="e.g. CS101"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
              
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Teacher Name</label>
                <input
                  type="text"
                  value={filters.teacherName}
                  onChange={(e) => setFilters(prev => ({ ...prev, teacherName: e.target.value }))}
                  placeholder="Teacher name"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
              
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Chapter</label>
                <input
                  type="text"
                  value={filters.chapterName}
                  onChange={(e) => setFilters(prev => ({ ...prev, chapterName: e.target.value }))}
                  placeholder="Chapter name"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
              
              <div>
                <label className="block text-xs sm:text-sm font-medium text-gray-700 mb-1">Tags</label>
                <input
                  type="text"
                  value={filters.tags}
                  onChange={(e) => setFilters(prev => ({ ...prev, tags: e.target.value }))}
                  placeholder="Tags (keywords)"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
            
            <div className="flex justify-stretch sm:justify-end">
              <button
                onClick={() => handleAdvancedSearch(searchQuery, searchType, filters, sortBy, sortOrder)}
                className="w-full sm:w-auto px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 focus:ring-2 focus:ring-primary-500 focus:outline-none transition-all duration-200 text-sm"
              >
                Apply Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results Section */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600"></div>
        </div>
      ) : searchInitiated ? (
        renderResults()
      ) : (
        <div>
          <h2 className="text-xl font-semibold text-gray-900 mb-4">All Available Courses</h2>
          {initialLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
              <span className="ml-2 text-gray-600">Loading courses...</span>
            </div>
          ) : allCourses.length === 0 ? (
            <div className="text-center py-12">
              <SchoolRounded className="text-6xl text-gray-300 mb-4 mx-auto" />
              <p className="text-gray-500 text-lg">No courses available</p>
              <p className="text-gray-400">Check back later for new courses</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:gap-6 grid-cols-1 lg:grid-cols-2">
              {allCourses.map((course, index) => (
                <Link 
                  key={course.id || index} 
                  href={`/course-overview/${course.id}`}
                  className="block"
                >
                  <SearchCard 
                    main_title={course.course_name || course.name} 
                    subtitle1={`by ${course.teacher_name}`} 
                    subtitle2={course.course_code && `Course Code: ${course.course_code}`}
                    description={course.description}
                    type="course" 
                    subtitle3="course"
                    chaptersCount={course.chapter_count}
                    lecturesCount={course.lecture_count}
                    enrollmentCount={course.enrollment_count}
                  />
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}