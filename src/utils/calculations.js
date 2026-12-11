import { GRADE_POINTS } from '../constants/domain.js';

export function projectGpa({
  priorCredits = 0,
  priorQualityPoints = 0,
  marks = [],
}) {
  let earnedCredits = 0;
  let qualityPoints = priorQualityPoints;
  const seenCourseIds = new Set();

  // لكل مساق جديد درجة واحدة، والانسحاب لا يضيف ساعات أو نقاطًا.
  for (const { courseId, grade, credits } of marks) {
    if (
      seenCourseIds.has(courseId) ||
      !Object.hasOwn(GRADE_POINTS, grade) ||
      !Number.isInteger(credits) ||
      credits < 1 ||
      credits > 12
    )
      continue;

    seenCourseIds.add(courseId);
    const points = GRADE_POINTS[grade];
    if (points === null) continue;
    earnedCredits += credits;
    qualityPoints += credits * points;
  }

  const gradedCredits = priorCredits + earnedCredits;
  return {
    projectedGpa: gradedCredits > 0 ? qualityPoints / gradedCredits : null,
    earnedCredits,
  };
}

function numericXp(value) {
  return Number.isFinite(value) ? value : 0;
}

export function calculateXp({
  baseXp = 0,
  claims = [],
  attendance = [],
  skillDelta = 0,
}) {
  const countedSources = new Set();
  let claimXp = 0;

  for (const claim of claims) {
    const source = claim.sourceKey ?? claim.id;
    if (countedSources.has(source) || !Number.isFinite(claim.xp)) continue;
    countedSources.add(source);
    claimXp += claim.xp;
  }

  const attendanceXp = attendance.reduce(
    (total, entry) => total + numericXp(entry.xp),
    0,
  );
  return numericXp(baseXp) + claimXp + attendanceXp + numericXp(skillDelta);
}

export function hasLectureConflict(candidate, lectures) {
  const startsAt = Date.parse(candidate.startsAt);
  const endsAt = Date.parse(candidate.endsAt);
  if (!(startsAt < endsAt)) return false;

  return lectures.some((lecture) => {
    if (candidate.id && lecture.id === candidate.id) return false;
    if (
      candidate.userId &&
      lecture.userId &&
      lecture.userId !== candidate.userId
    )
      return false;

    const lectureStart = Date.parse(lecture.startsAt);
    const lectureEnd = Date.parse(lecture.endsAt);
    return (
      lectureStart < lectureEnd &&
      startsAt < lectureEnd &&
      lectureStart < endsAt
    );
  });
}
