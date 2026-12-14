import { claimReward } from '../../services/claims.js';
import { claims, quests } from '../../services/resources.js';
import { toLocalDate } from './pageDates.js';

export const QUEST_XP = 10;

export function collectionState(...results) {
  const status = results.some((result) => result.status === 'error')
    ? 'error'
    : results.some((result) => result.status === 'loading')
      ? 'loading'
      : 'ready';
  return { status, reload: () => Promise.all(results.map((result) => result.reload())) };
}

// نستخدم خدمة الفريق لمكافأة المهمة، حتى تظهر في كل صفحات الحساب.
export async function setQuestStatus(userId, quest, status) {
  await quests.patch(quest.id, {
    status,
    completedAt: status === 'done' ? (quest.completedAt || new Date().toISOString()) : null,
  });
  if (status === 'done') {
    await claimReward({
      userId,
      sourceKey: 'quest-' + quest.id,
      xp: QUEST_XP,
      localDate: toLocalDate(),
    });
  }
}

export async function claimDaily(userId, localDate) {
  const daily = await quests.list({ userId, dailyDate: localDate });
  if (!daily.length || daily.some((quest) => quest.status !== 'done'))
    throw new Error('Daily quests are incomplete');

  const sourceKey = 'daily-' + localDate;
  const [existing] = await claims.list({ userId, sourceKey });
  if (existing) return existing;

  // معرّف ثابت يمنع تسجيل المكافأة مرتين لنفس الحساب واليوم.
  try {
    return await claims.create({
      id: 'claim-' + userId + '-' + sourceKey,
      userId,
      sourceKey,
      xp: 50,
      localDate,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    const [saved] = await claims.list({ userId, sourceKey });
    if (!saved) throw error;
    return saved;
  }
}
