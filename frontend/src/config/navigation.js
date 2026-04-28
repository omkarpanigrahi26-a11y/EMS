import {
  LayoutDashboard,
  Calendar,
  Users,
  Briefcase,
  Map,
  PieChart,
  Bell,
  CheckSquare,
  FileCheck,
  ShieldAlert
} from 'lucide-react';

import ROUTES from './routes';

// ── Admin Links ──────────────────────────────────
export const adminNavigation = [
  { name: 'System Overview', path: ROUTES.ADMIN_DASHBOARD, icon: LayoutDashboard, section: 'Overview' },
  { name: 'User Management', path: ROUTES.ADMIN_USERS,     icon: Users,           section: 'Management' },
  { name: 'Security Logs',   path: ROUTES.ADMIN_LOGS,      icon: ShieldAlert,     section: 'Security' },
];

// ── Coordinator Links ────────────────────────────
export const coordinatorNavigation = [
  { name: 'Dashboard',      path: ROUTES.COORD_DASHBOARD,   icon: LayoutDashboard, section: 'Overview' },
  { name: 'Data Ingest',    path: ROUTES.COORD_INGESTION,   icon: Users,           section: 'Phase 1' },
  { name: 'Rooms',          path: ROUTES.COORD_ROOMS,       icon: Map,             section: 'Phase 1' },
  { name: 'Preferences',    path: ROUTES.COORD_PREFERENCES, icon: CheckSquare,     section: 'Phase 2' },
  { name: 'Allocation',     path: ROUTES.COORD_ALLOCATION,  icon: Briefcase,       section: 'Phase 3' },
  { name: 'Seating',        path: ROUTES.COORD_SEATING,     icon: PieChart,        section: 'Phase 3' },
];

// ── Faculty Links ────────────────────────────────
export const facultyNavigation = [
  { name: 'Dashboard',   path: ROUTES.FACULTY_DASHBOARD,    icon: LayoutDashboard, section: 'Overview' },
  { name: 'My Duties',   path: ROUTES.FACULTY_DUTIES,       icon: Briefcase,       section: 'My Work' },
  { name: 'Preferences', path: ROUTES.FACULTY_PREFERENCES,  icon: CheckSquare,     section: 'My Work' },
];

// ── HOD Links ────────────────────────────────────
export const hodNavigation = [
  { name: 'Dashboard',   path: ROUTES.HOD_DASHBOARD,   icon: LayoutDashboard, section: 'Overview' },
  { name: 'Review',      path: ROUTES.HOD_REVIEW,      icon: FileCheck,       section: 'Approvals' },
  { name: 'Exceptions',  path: ROUTES.HOD_EXCEPTIONS,  icon: ShieldAlert,     section: 'Oversight' },
  { name: 'Force Assigned', path: ROUTES.HOD_MASTER_ROSTER, icon: Briefcase,     section: 'Overrides' },
];

/**
 * Returns the correct navigation array for a given role.
 * @param {'admin'|'coordinator'|'faculty'|'hod'|'dean'} role
 */
export const getNavigationByRole = (role) => {
  switch (role) {
    case 'admin':
      return adminNavigation;
    case 'coordinator':
      return coordinatorNavigation;
    case 'faculty':
      return facultyNavigation;
    case 'hod':
    case 'dean':
      return hodNavigation;
    default:
      return [];
  }
};
