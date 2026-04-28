/**
 * Application Route Definitions
 * ==============================
 * Single source of truth for every route path in the application.
 *
 * Convention:
 *   /  (slash)  → separate pages    e.g. /admin/schedule
 *   -  (hyphen) → compound name     e.g. /student-schedule
 */

const ROUTES = {
  // ── Public / Auth ──────────────────────────────
  LOGIN:             '/login',
  STUDENT_SCHEDULE:  '/student-schedule',

  // ── Dashboard (index per role) ─────────────────
  HOME:              '/',

  // ── Admin ────────────────────────────────────────
  ADMIN_DASHBOARD:   '/admin/dashboard',
  ADMIN_USERS:       '/admin/users',
  ADMIN_LOGS:        '/admin/logs',

  // ── Coordinator ──────────────────────────────────
  COORD_DASHBOARD:    '/coordinator/dashboard',
  COORD_INGESTION:    '/coordinator/ingestion',
  COORD_ROOMS:        '/coordinator/rooms',
  COORD_PREFERENCES:  '/coordinator/preferences',
  COORD_PREF_BOARD:   '/coordinator/preference-board',
  COORD_ALLOCATION:   '/coordinator/allocation',
  COORD_EXCEPTIONS:   '/coordinator/exceptions',
  COORD_SEATING:      '/coordinator/seating',

  // ── Faculty ────────────────────────────────────
  FACULTY_DASHBOARD: '/faculty/dashboard',
  FACULTY_DUTIES:    '/faculty/duties',
  FACULTY_PREFERENCES: '/faculty/preferences',
  
  // ── HOD / Dean ──────────────────────────────────
  HOD_DASHBOARD:      '/hod/dashboard',
  HOD_REVIEW:         '/hod/review',
  HOD_EXCEPTIONS:     '/hod/exceptions',
  HOD_MASTER_ROSTER:  '/hod/master-roster',

  // ── Catch-all ──────────────────────────────────
  NOT_FOUND:         '*',
};

export default ROUTES;
