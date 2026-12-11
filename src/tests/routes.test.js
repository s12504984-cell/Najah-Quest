import { describe, expect, it } from 'vitest';
import { ACTION_IDS } from '../constants/actions.js';
import { PAGE_IDS, ROUTES, pageUrl, safeReturnUrl } from '../routes/routes.js';

describe('shared route contract', () => {
  it('retains 15 unique page routes and the canonical action keys', () => {
    expect(new Set(Object.values(ROUTES).map(({ path }) => path)).size).toBe(
      15,
    );
    expect(Object.keys(ACTION_IDS)).toHaveLength(235);
    expect(ACTION_IDS.EXAM_COUNTDOWN_ADD_EXAM).toBe('EXAM_COUNTDOWN_ADD_EXAM');
  });

  it('preserves only approved query keys and fragments on deep links', () => {
    const destination = pageUrl(PAGE_IDS.PAGE_EXAM_COUNTDOWN, {
      query: { examId: 'exam-comp231-mid', unused: 'unused' },
      section: 'war-room',
    });
    expect(destination).toBe(
      '/exams/countdown?examId=exam-comp231-mid#war-room',
    );
    expect(safeReturnUrl(destination)).toBe(destination);
    expect(safeReturnUrl('/simulator?mode=grades#missing')).toBe(
      '/simulator?mode=grades',
    );
  });

  it('rejects external targets, unknown paths and sign-in loops', () => {
    expect(safeReturnUrl('//example.com')).toBeNull();
    expect(safeReturnUrl('/\\example.com')).toBeNull();
    expect(safeReturnUrl('/unknown')).toBeNull();
    expect(safeReturnUrl('/?dialog=signin')).toBeNull();
  });

  it('rejects inherited route keys and invalid non-string return paths', () => {
    expect(pageUrl('constructor')).toBe('/');
    expect(pageUrl('toString', { section: 'features' })).toBe('/');
    expect(safeReturnUrl(5)).toBeNull();
  });
});
