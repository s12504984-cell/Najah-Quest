import { ApiError, apiRequest, isEntityId } from './apiClient.js';

const listeners = new Set();

export function subscribeResourceChanges(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify(collection) {
  listeners.forEach((listener) => listener(collection));
}

function isRecord(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function entityPath(collection, id) {
  if (!isEntityId(id)) throw new ApiError('VALIDATION');
  return '/' + collection + '/' + encodeURIComponent(id);
}

function sameInsert(saved, draft) {
  if (saved.userId !== draft.userId) return false;
  return Object.entries(draft).every(
    ([key, value]) => JSON.stringify(saved[key]) === JSON.stringify(value),
  );
}

function makeResource(
  collection,
  { filters = [], list = true, prefix, mutable, removable, defaults = {} } = {},
) {
  const path = '/' + collection;
  const resource = {
    async get(id, { signal } = {}) {
      const item = await apiRequest(entityPath(collection, id), { signal });
      if (!isRecord(item) || item.id !== id)
        throw new ApiError('INVALID_RESPONSE');
      return item;
    },
  };

  if (list) {
    resource.list = async (query = {}, { signal } = {}) => {
      const allowed = Object.fromEntries(
        Object.entries(query).filter(([key]) => filters.includes(key)),
      );
      const scoped = Object.hasOwn(allowed, 'userId');
      if (scoped && !isEntityId(allowed.userId))
        throw new ApiError('VALIDATION');
      const items = await apiRequest(path, { query: allowed, signal });
      if (!Array.isArray(items)) throw new ApiError('INVALID_RESPONSE');
      return scoped
        ? items.filter((item) => item?.userId === allowed.userId)
        : items;
    };
  }
  if (prefix) {
    resource.create = async (input) => {
      if (!isRecord(input)) throw new ApiError('VALIDATION');
      const body = {
        ...defaults,
        ...input,
        id: input.id ?? prefix + '-' + crypto.randomUUID(),
      };
      if (!isEntityId(body.userId) || !isEntityId(body.id))
        throw new ApiError('VALIDATION');
      let item;
      try {
        item = await apiRequest(path, { method: 'POST', body });
        if (!isRecord(item) || item.id !== body.id)
          throw new ApiError('INVALID_RESPONSE');
      } catch (error) {
        if (!input.id) throw error;
        const existing = await resource.get(body.id).catch(() => null);
        if (!existing) throw error;
        if (!sameInsert(existing, body)) throw new ApiError('CONFLICT', 409);
        item = existing;
      }
      notify(collection);
      return item;
    };
  }
  if (mutable) {
    resource.patch = async (id, changes) => {
      if (!isRecord(changes)) throw new ApiError('VALIDATION');
      const keys = Object.keys(changes);
      if (!keys.length || keys.some((key) => !mutable.includes(key)))
        throw new ApiError('VALIDATION');
      const item = await apiRequest(entityPath(collection, id), {
        method: 'PATCH',
        body: changes,
      });
      if (!isRecord(item) || item.id !== id)
        throw new ApiError('INVALID_RESPONSE');
      notify(collection);
      return item;
    };
  }
  if (removable) {
    resource.remove = async (id) => {
      await apiRequest(entityPath(collection, id), { method: 'DELETE' });
      notify(collection);
    };
  }
  return resource;
}

export const accounts = makeResource('accounts', { filters: ['active'] });
export const profiles = makeResource('profiles', {
  list: false,
  mutable: [
    'majorId',
    'year',
    'displayNameOverride',
    'studentNumberAlias',
    'archetype',
    'avatarId',
    'interests',
    'dailyGoalHours',
    'leaderboardVisible',
    'equippedBadgeIds',
    'bookmarkedResourceIds',
    'savedOpportunityIds',
    'portfolioNotes',
    'skillState',
  ],
});
export const courses = makeResource('courses', {
  filters: ['facultyId', 'category'],
});
export const majors = makeResource('majors', {
  filters: ['facultyId', 'degree'],
});
export const enrollments = makeResource('enrollments', {
  filters: ['userId', 'termId', 'courseId', 'state'],
  prefix: 'enrollment',
  defaults: { state: 'planned', awardedCredits: 0 },
  mutable: ['state'],
  removable: true,
});
export const lectures = makeResource('lectures', {
  filters: ['userId', 'courseId'],
  prefix: 'lecture',
  defaults: { notes: '' },
  mutable: [
    'courseId',
    'title',
    'translation',
    'startsAt',
    'endsAt',
    'room',
    'kind',
    'notes',
  ],
  removable: true,
});
export const attendance = makeResource('attendance', {
  filters: ['userId', 'lectureId', 'localDate'],
  prefix: 'attendance',
});
export const quests = makeResource('quests', {
  filters: [
    'userId',
    'courseId',
    'termId',
    'status',
    'parentQuestId',
    'dailyDate',
  ],
  prefix: 'quest',
  defaults: { notes: '', status: 'todo', priority: 'normal' },
  mutable: [
    'title',
    'translation',
    'notes',
    'priority',
    'dueAt',
    'status',
    'completedAt',
  ],
  removable: true,
});
export const exams = makeResource('exams', {
  filters: ['userId', 'courseId', 'termId', 'status'],
  prefix: 'exam',
  defaults: { status: 'scheduled', prep: [], resourceIds: [] },
  mutable: [
    'courseId',
    'termId',
    'title',
    'translation',
    'startsAt',
    'durationMinutes',
    'room',
    'kind',
    'status',
    'prep',
    'resourceIds',
    'weightPercent',
  ],
  removable: true,
});
export const studySessions = makeResource('studySessions', {
  filters: ['userId', 'courseId', 'status', 'examId', 'plannedFor'],
  prefix: 'study',
  defaults: { status: 'planned' },
  mutable: [
    'courseId',
    'title',
    'translation',
    'plannedFor',
    'durationMinutes',
    'mode',
    'status',
    'examId',
    'questId',
    'completedAt',
  ],
});
export const resources = makeResource('resources', {
  filters: ['courseId', 'facultyId', 'category'],
});
export const challenges = makeResource('challenges', {
  filters: ['category', 'status', 'userId'],
  prefix: 'challenge',
  defaults: { status: 'available', completionDates: [] },
  mutable: [
    'title',
    'translation',
    'category',
    'status',
    'dueAt',
    'submissionNote',
    'completionDates',
    'repoUrl',
  ],
  removable: true,
});
export const claims = makeResource('claims', {
  filters: ['userId', 'sourceKey', 'localDate'],
  prefix: 'claim',
});
export const scenarios = makeResource('scenarios', {
  filters: ['userId', 'mode', 'termId'],
  prefix: 'scenario',
});
export const notifications = makeResource('notifications', {
  filters: ['userId'],
  mutable: ['readAt'],
});
