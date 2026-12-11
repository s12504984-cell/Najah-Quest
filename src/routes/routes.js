export const PAGE_IDS = Object.freeze({
  PAGE_HOME: 'PAGE_HOME',
  PAGE_DASHBOARD: 'PAGE_DASHBOARD',
  PAGE_WEEKLY_SCHEDULE: 'PAGE_WEEKLY_SCHEDULE',
  PAGE_SEMESTER_PLANNER: 'PAGE_SEMESTER_PLANNER',
  PAGE_STUDY_PLANNER: 'PAGE_STUDY_PLANNER',
  PAGE_EXAM_COUNTDOWN: 'PAGE_EXAM_COUNTDOWN',
  PAGE_MAJOR_EXPLORER: 'PAGE_MAJOR_EXPLORER',
  PAGE_SKILL_TREE: 'PAGE_SKILL_TREE',
  PAGE_CAREER_ROADMAP: 'PAGE_CAREER_ROADMAP',
  PAGE_UNIVERSITY_JOURNEY: 'PAGE_UNIVERSITY_JOURNEY',
  PAGE_RESOURCES_HUB: 'PAGE_RESOURCES_HUB',
  PAGE_STUDENT_CHALLENGES: 'PAGE_STUDENT_CHALLENGES',
  PAGE_DECISION_SIMULATOR: 'PAGE_DECISION_SIMULATOR',
  PAGE_STUDENT_PROFILE: 'PAGE_STUDENT_PROFILE',
  PAGE_ACHIEVEMENTS: 'PAGE_ACHIEVEMENTS',
});

export const ROUTES = Object.freeze({
  PAGE_HOME: {
    path: '/',
    titleKey: 'navigation.home',
    auth: false,
    sectionIds: ['features', 'faq'],
  },
  PAGE_DASHBOARD: {
    path: '/dashboard',
    titleKey: 'navigation.dashboard',
    auth: true,
    sectionIds: ['daily-quests', 'schedule', 'trophies'],
  },
  PAGE_WEEKLY_SCHEDULE: {
    path: '/schedule/weekly',
    titleKey: 'navigation.weeklySchedule',
    auth: true,
    sectionIds: ['lecture-details'],
  },
  PAGE_SEMESTER_PLANNER: {
    path: '/planner/semester',
    titleKey: 'navigation.semesterPlanner',
    auth: true,
    sectionIds: ['board', 'academic-plan', 'radar'],
  },
  PAGE_STUDY_PLANNER: {
    path: '/planner/study',
    titleKey: 'navigation.studyPlanner',
    auth: true,
    sectionIds: ['timer', 'focus-blocks'],
  },
  PAGE_EXAM_COUNTDOWN: {
    path: '/exams/countdown',
    titleKey: 'navigation.examCountdown',
    auth: true,
    sectionIds: ['war-room', 'upcoming-exams'],
  },
  PAGE_MAJOR_EXPLORER: {
    path: '/majors',
    titleKey: 'navigation.majorExplorer',
    auth: true,
    sectionIds: ['major-detail'],
  },
  PAGE_SKILL_TREE: {
    path: '/skills',
    titleKey: 'navigation.skillTree',
    auth: true,
    sectionIds: ['skill-detail'],
  },
  PAGE_CAREER_ROADMAP: {
    path: '/career',
    titleKey: 'navigation.careerRoadmap',
    auth: true,
    sectionIds: ['career-phases', 'opportunities'],
  },
  PAGE_UNIVERSITY_JOURNEY: {
    path: '/journey',
    titleKey: 'navigation.universityJourney',
    auth: true,
    sectionIds: ['degree-map', 'transcript'],
  },
  PAGE_RESOURCES_HUB: {
    path: '/resources',
    titleKey: 'navigation.resourcesHub',
    auth: true,
    sectionIds: ['resource-list'],
  },
  PAGE_STUDENT_CHALLENGES: {
    path: '/challenges',
    titleKey: 'navigation.studentChallenges',
    auth: true,
    sectionIds: ['raids', 'rankings'],
  },
  PAGE_DECISION_SIMULATOR: {
    path: '/simulator',
    titleKey: 'navigation.decisionSimulator',
    auth: true,
    sectionIds: ['scenario-history'],
  },
  PAGE_STUDENT_PROFILE: {
    path: '/profile',
    titleKey: 'navigation.studentProfile',
    auth: true,
    sectionIds: ['settings', 'badges'],
  },
  PAGE_ACHIEVEMENTS: {
    path: '/achievements',
    titleKey: 'navigation.achievements',
    auth: true,
    sectionIds: ['badge-grid', 'activity'],
  },
});

const queryKeys = {
  PAGE_HOME: ['dialog', 'returnTo'],
  PAGE_WEEKLY_SCHEDULE: ['date', 'lectureId'],
  PAGE_SEMESTER_PLANNER: ['termId', 'courseId', 'status', 'scenarioId'],
  PAGE_STUDY_PLANNER: ['courseId', 'sessionId'],
  PAGE_EXAM_COUNTDOWN: ['examId', 'season'],
  PAGE_MAJOR_EXPLORER: ['majorId'],
  PAGE_CAREER_ROADMAP: ['trackId'],
  PAGE_RESOURCES_HUB: ['category', 'courseId'],
  PAGE_STUDENT_CHALLENGES: ['category'],
  PAGE_DECISION_SIMULATOR: ['mode', 'courseId', 'majorId', 'scenarioId'],
  PAGE_UNIVERSITY_JOURNEY: ['termId'],
};

export function pageUrl(pageId, { query = {}, section } = {}) {
  if (!Object.hasOwn(ROUTES, pageId)) return '/';
  const route = ROUTES[pageId];
  const parameters = new URLSearchParams();
  for (const key of queryKeys[pageId] ?? []) {
    const value =
      query instanceof URLSearchParams ? query.get(key) : query[key];
    if (typeof value === 'string' && value.trim()) parameters.set(key, value);
  }
  const search = parameters.size ? '?' + parameters.toString() : '';
  const hash = route.sectionIds.includes(section) ? '#' + section : '';
  return route.path + search + hash;
}

export function safeReturnUrl(candidate) {
  if (
    typeof candidate !== 'string' ||
    !candidate.startsWith('/') ||
    candidate.startsWith('//')
  )
    return null;
  if (
    [...candidate].some(
      (character) =>
        character.charCodeAt(0) < 32 || character.charCodeAt(0) === 92,
    )
  )
    return null;
  const url = new URL(candidate, 'https://najah.invalid');
  const pageId = Object.keys(ROUTES).find(
    (id) => ROUTES[id].path === url.pathname,
  );
  if (!pageId || pageId === PAGE_IDS.PAGE_HOME) return null;
  return pageUrl(pageId, {
    query: url.searchParams,
    section: url.hash.slice(1),
  });
}
