export const CAMPUS_TIME_ZONE = 'Asia/Hebron';
export const GRADE_POINTS = Object.freeze({
  A: 4,
  'A-': 3.75,
  'B+': 3.5,
  B: 3,
  'C+': 2.5,
  W: null,
});
export const STUDY_MODES = Object.freeze({
  balanced: { focusMinutes: 25, breakMinutes: 5 },
  deep: { focusMinutes: 50, breakMinutes: 10 },
  tactical: { focusMinutes: 15, breakMinutes: 3 },
});
export const RESOURCE_CATEGORIES = Object.freeze([
  'past-exams',
  'study-notes',
  'slides',
  'code',
  'books',
  'dev-tools',
  'campus-links',
  'tutorials',
]);

export const TERMS = Object.freeze([
  {
    id: 'term-demo',
    label: {
      en: 'Autumn demo term',
      ar: 'الفصل الأول التجريبي',
    },
    startsOn: '2026-12-01',
    endsOn: '2027-01-30',
  },
  {
    id: 'term-demo-spring',
    label: {
      en: 'Spring demo term',
      ar: 'الفصل الثاني التجريبي',
    },
    startsOn: '2027-02-01',
    endsOn: '2027-06-15',
  },
]);

export const SKILLS = Object.freeze([
  {
    id: 'skill-algorithms',
    label: {
      en: 'Algorithms',
      ar: 'الخوارزميات',
    },
    branch: 'algorithms',
    tier: 1,
    requiresIds: [],
    pointsCost: 2,
    xpAward: 0,
  },
]);

export const CAREER_TRACKS = Object.freeze([
  {
    id: 'career-backend',
    title: {
      en: 'Backend',
      ar: 'الواجهة الخلفية',
    },
    phaseIds: ['foundations'],
    opportunityIds: ['opp-demo'],
    majorIds: ['major-cs'],
  },
]);

export const OPPORTUNITIES = Object.freeze([
  {
    id: 'opp-demo',
    title: {
      en: 'Mock internship',
      ar: 'تدريب تجريبي',
    },
    trackId: 'career-backend',
  },
]);

export const BADGES = Object.freeze([
  {
    id: 'badge-first-study',
    title: {
      en: 'First Focus',
      ar: 'أول جلسة تركيز',
    },
    category: 'academic',
    rarity: 'common',
    ruleKey: 'one-study-session',
  },
]);

export const EPISODES = Object.freeze([
  {
    id: 'episode-midterms',
    title: {
      en: 'Midterms and a project',
      ar: 'امتحانات ومشروع',
    },
    branches: [
      {
        key: 'A',
        readiness: 85,
        balance: 73,
        energy: 64,
      },
      {
        key: 'B',
        readiness: 90,
        balance: 30,
        energy: 20,
      },
      {
        key: 'C',
        readiness: 74,
        balance: 65,
        energy: 50,
      },
    ],
  },
]);
