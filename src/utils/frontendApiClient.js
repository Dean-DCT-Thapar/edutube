/**
 * Frontend API Client - For client-side requests to Next.js API routes
 * This handles browser-side requests to our own API endpoints
 */

import { getApiBaseUrl } from './apiConfig';
import { endVisit, flushVisit } from '@/lib/analytics';

class FrontendApiClient {
  constructor() {
    this.baseURL = getApiBaseUrl();
  }

  async refreshAccessToken() {
    const refreshUrl = `${this.baseURL}/api/refresh-token`;
    const response = await fetch(refreshUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    });

    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      let message = 'Unable to refresh session';
      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        message = data?.message || message;
      }
      const err = new Error(message);
      err.status = response.status;
      throw err;
    }

    return true;
  }

  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const canRetryWithRefresh = endpoint !== '/api/refresh-token' && !options._retryAfterRefresh;
    
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include', // Include cookies
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    // Add timeout to fetch request
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30 second timeout

    try {
      const response = await fetch(url, {
        ...config,
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);
      
      // Handle non-JSON responses
      const contentType = response.headers.get('content-type');
      let data;
      
      if (contentType && contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      if (!response.ok) {
        if (response.status === 401 && canRetryWithRefresh) {
          try {
            await this.refreshAccessToken();
            return this.request(endpoint, { ...options, _retryAfterRefresh: true });
          } catch (refreshError) {
            // Fall through and throw original request error below.
            console.warn('Session refresh failed:', refreshError?.message || refreshError);
          }
        }

        const err = new Error(
          typeof data === 'object' && data?.message
            ? data.message
            : `HTTP error! status: ${response.status}`
        );
        err.status = response.status;
        if (typeof data === 'object' && data) err.data = data;
        throw err;
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error.name === 'AbortError') {
        console.error(`API request timeout: ${config.method || 'GET'} ${url}`);
        throw new Error('Request timeout - please try again');
      }
      
      console.error(`API request failed: ${config.method || 'GET'} ${url}`, error);
      throw error;
    }
  }

  // HTTP method shortcuts
  get(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'GET' });
  }

  post(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'POST', body });
  }

  put(endpoint, body, options = {}) {
    return this.request(endpoint, { ...options, method: 'PUT', body });
  }

  delete(endpoint, options = {}) {
    return this.request(endpoint, { ...options, method: 'DELETE' });
  }

  // Common API calls
  async login(email, password) {
    return this.post('/api/login', { email, password });
  }

  async logout() {
    endVisit();
    return this.post('/api/logout');
  }

  async verifyAuth() {
    return this.get('/api/verify-auth');
  }

  async startStudentViewMode() {
    // Visits as a student are not recorded: what is waiting must go before the view starts, and
    // what came during it before it stops.
    flushVisit();
    return this.post('/api/student-view');
  }

  async stopStudentViewMode() {
    flushVisit();
    return this.delete('/api/student-view');
  }

  async getUserData() {
    return this.get('/api/get-user-data');
  }

  async getAvatarVariant() {
    return this.get('/api/user/avatar-variant');
  }

  async updateAvatarVariant(avatarVariant) {
    return this.put('/api/user/avatar-variant', { avatar_variant: avatarVariant });
  }

  async enrollCourse(courseInstanceId) {
    return this.post('/api/enrollment', { courseInstanceId });
  }

  async unenrollCourse(courseInstanceId) {
    return this.delete('/api/enrollment', { body: { courseInstanceId } });
  }

  async checkEnrollment(courseId) {
    return this.get(`/api/enrollment/check/${courseId}`);
  }

  async getWatchHistory() {
    return this.get('/api/watch-history');
  }

  async updateWatchProgress(lectureId, currentTime, duration) {
    return this.post('/api/watch-history/progress', {
      lecture_id: lectureId,
      progress: currentTime,
      duration: duration || currentTime
    });
  }

  /** Public search (no session needed); same body and result as /api/advanced-search. */
  async search(body) {
    return this.post('/api/search', body);
  }

  async quickSearch(query) {
    return this.get(`/api/quick-search?q=${encodeURIComponent(query)}&limit=8`);
  }
}

// Export a singleton instance
const frontendApi = new FrontendApiClient();
export default frontendApi;

// Also export the class for custom instances if needed
export { FrontendApiClient };
