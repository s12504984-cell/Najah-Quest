import { readFile, writeFile } from 'node:fs/promises';
import { TERMS } from '../src/constants/domain.js';

const seedFile = new URL('./seed.json', import.meta.url);
const dbFile = new URL('./db.json', import.meta.url);
const seedDate = '2026-12-10';
const input = process.argv.slice(2);
const demoDate = input[0] === '--date' ? input[1] : seedDate;

if (
  (input.length && (input.length !== 2 || input[0] !== '--date')) ||
  !/^\d{4}-\d{2}-\d{2}$/.test(demoDate ?? '') ||
  new Date(demoDate).toJSON()?.slice(0, 10) !== demoDate
) {
  throw new Error(
    'استخدم npm run mock:reset -- --date YYYY-MM-DD لإعادة الضبط بتاريخ تجريبي محدد.',
  );
}

const seed = JSON.parse(await readFile(seedFile, 'utf8'));
const termIds = new Set(TERMS.map(({ id }) => id));
const idsByCollection = Object.fromEntries(
  Object.entries(seed).map(([key, rows]) => [
    key,
    new Set(rows.map(({ id }) => id)),
  ]),
);
const relationships = {
  userId: 'accounts',
  courseId: 'courses',
  majorId: 'majors',
  lectureId: 'lectures',
  examId: 'exams',
  questId: 'quests',
  parentQuestId: 'quests',
  syllabusResourceId: 'resources',
};

for (const [key, rows] of Object.entries(seed)) {
  if (idsByCollection[key].size !== rows.length)
    throw new Error('معرّفات مكررة في ' + key);
  for (const row of rows) {
    if (!/^[a-z0-9][a-z0-9_-]{0,190}$/.test(row.id))
      throw new Error('معرّف غير صالح في ' + key);
    for (const [field, target] of Object.entries(relationships)) {
      if (row[field] && !idsByCollection[target].has(row[field]))
        throw new Error('مرجع غير موجود في ' + row.id);
    }
    if (row.termId && !termIds.has(row.termId))
      throw new Error('فصل غير موجود في ' + row.id);
  }
}

const delta = Date.parse(demoDate) - Date.parse(seedDate);
const dateFields = new Set([
  'startsAt',
  'endsAt',
  'checkedInAt',
  'dueAt',
  'dailyDate',
  'plannedFor',
  'completedAt',
  'localDate',
  'createdAt',
  'updatedAt',
  'readAt',
]);

if (delta) {
  for (const rows of Object.values(seed)) {
    for (const row of rows) {
      for (const [key, value] of Object.entries(row)) {
        if (!dateFields.has(key) || !value) continue;
        const shifted = new Date(Date.parse(value) + delta).toISOString();
        row[key] = value.length === 10 ? shifted.slice(0, 10) : shifted;
      }
    }
  }
}

await writeFile(dbFile, JSON.stringify(seed, null, 2) + '\n', 'utf8');
console.log('تم تجهيز قاعدة البيانات التجريبية.');
