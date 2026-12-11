import assert from 'node:assert/strict';
import { test } from 'vitest';
import {
  calculateXp,
  hasLectureConflict,
  projectGpa,
} from '../utils/calculations.js';

test('projects GPA with credit weighting and excludes withdrawn and duplicate courses', () => {
  const result = projectGpa({
    priorCredits: 30,
    priorQualityPoints: 105,
    marks: [
      { courseId: 'course-first', grade: 'A', credits: 3 },
      { courseId: 'course-first', grade: 'B', credits: 3 },
      { courseId: 'course-second', grade: 'W', credits: 3 },
    ],
  });

  assert.deepEqual(result, { projectedGpa: 117 / 33, earnedCredits: 3 });
});

test('returns an unavailable GPA when there are no graded credits', () => {
  assert.deepEqual(
    projectGpa({
      marks: [{ courseId: 'course-first', grade: 'W', credits: 3 }],
    }),
    {
      projectedGpa: null,
      earnedCredits: 0,
    },
  );
});

test('ignores invalid credits before recording a course as counted', () => {
  assert.deepEqual(
    projectGpa({
      marks: [
        { courseId: 'course-first', grade: 'A', credits: 0 },
        { courseId: 'course-first', grade: 'B', credits: 3 },
      ],
    }),
    { projectedGpa: 3, earnedCredits: 3 },
  );
});

test('keeps prior GPA and earns no new credits after withdrawing from all scenario courses', () => {
  assert.deepEqual(
    projectGpa({
      priorCredits: 6,
      priorQualityPoints: 21,
      marks: [{ courseId: 'course-first', grade: 'W', credits: 3 }],
    }),
    { projectedGpa: 3.5, earnedCredits: 0 },
  );
});

test('counts one claim per source and adds attendance and skill XP', () => {
  assert.equal(
    calculateXp({
      baseXp: 100,
      claims: [
        { sourceKey: 'study-first', xp: 20 },
        { sourceKey: 'study-first', xp: 20 },
        { sourceKey: 'quest-first', xp: 10 },
      ],
      attendance: [{ xp: 25 }],
      skillDelta: 5,
    }),
    160,
  );
});

test('ignores malformed XP values and keeps the next valid claim for a source', () => {
  assert.equal(
    calculateXp({
      baseXp: '100',
      attendance: [{ xp: null }, { xp: 15 }],
      claims: [
        { sourceKey: 'study-first', xp: '20' },
        { sourceKey: 'study-first', xp: 20 },
      ],
      skillDelta: -5,
    }),
    30,
  );
});

test('checks half-open lecture overlaps within one account and ignores the edited record', () => {
  const lecture = {
    id: 'lecture-first',
    userId: 'account-demo',
    startsAt: '2026-12-10T08:00:00Z',
    endsAt: '2026-12-10T09:00:00Z',
  };

  assert.equal(hasLectureConflict(lecture, [lecture]), false);
  assert.equal(
    hasLectureConflict({ ...lecture, id: 'lecture-second' }, [lecture]),
    true,
  );
  assert.equal(
    hasLectureConflict(
      { ...lecture, id: 'lecture-second', userId: 'account-other' },
      [lecture],
    ),
    false,
  );
  assert.equal(
    hasLectureConflict(
      {
        ...lecture,
        id: 'lecture-next',
        startsAt: '2026-12-10T09:00:00Z',
        endsAt: '2026-12-10T10:00:00Z',
      },
      [lecture],
    ),
    false,
  );
});
