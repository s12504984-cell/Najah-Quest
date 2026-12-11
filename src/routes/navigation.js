import { PAGE_IDS, ROUTES } from './routes.js';

export const NAVIGATION = [
  [PAGE_IDS.PAGE_HOME, 'home', 'main'],
  [PAGE_IDS.PAGE_DASHBOARD, 'grid_view', 'main'],
  [PAGE_IDS.PAGE_STUDENT_PROFILE, 'badge', 'main'],
  [PAGE_IDS.PAGE_SEMESTER_PLANNER, 'calendar_month', 'plan'],
  [PAGE_IDS.PAGE_WEEKLY_SCHEDULE, 'schedule', 'plan'],
  [PAGE_IDS.PAGE_EXAM_COUNTDOWN, 'timer', 'plan'],
  [PAGE_IDS.PAGE_STUDY_PLANNER, 'menu_book', 'plan'],
  [PAGE_IDS.PAGE_DECISION_SIMULATOR, 'neurology', 'grow'],
  [PAGE_IDS.PAGE_SKILL_TREE, 'account_tree', 'grow'],
  [PAGE_IDS.PAGE_STUDENT_CHALLENGES, 'sports_esports', 'grow'],
  [PAGE_IDS.PAGE_ACHIEVEMENTS, 'military_tech', 'grow'],
  [PAGE_IDS.PAGE_UNIVERSITY_JOURNEY, 'explore', 'explore'],
  [PAGE_IDS.PAGE_MAJOR_EXPLORER, 'school', 'explore'],
  [PAGE_IDS.PAGE_CAREER_ROADMAP, 'route', 'explore'],
  [PAGE_IDS.PAGE_RESOURCES_HUB, 'folder_open', 'explore'],
].map(([pageId, icon, group]) => ({
  pageId,
  labelKey: ROUTES[pageId].titleKey,
  icon,
  group,
}));
