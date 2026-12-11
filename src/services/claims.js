import { ApiError, isEntityId } from './apiClient.js';
import { claims, quests, studySessions } from './resources.js';

const pending = new Map();

export async function claimReward({ userId, sourceKey, xp, localDate }) {
  if (!isEntityId(userId) || !isEntityId(sourceKey))
    throw new ApiError('VALIDATION');
  const id = 'claim-' + userId + '-' + sourceKey;
  const isStudy = sourceKey.startsWith('study-');
  const validRule =
    (isStudy && xp === 20) || (sourceKey.startsWith('quest-') && xp === 10);
  if (
    !validRule ||
    !isEntityId(id) ||
    typeof localDate !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(localDate) ||
    new Date(localDate).toJSON()?.slice(0, 10) !== localDate
  ) {
    throw new ApiError('VALIDATION');
  }

  if (!pending.has(id)) {
    const attempt = saveClaim(
      { id, userId, sourceKey, xp, localDate },
      isStudy,
    );
    pending.set(
      id,
      attempt.finally(() => pending.delete(id)),
    );
  }
  return pending.get(id);
}

async function saveClaim({ id, userId, sourceKey, xp, localDate }, isStudy) {
  const [existing] = await claims.list({ userId, sourceKey });
  if (existing?.xp === xp) return existing;
  if (existing) throw new ApiError('CONFLICT', 409);

  const record = await (isStudy ? studySessions : quests).get(
    sourceKey.slice(6),
  );
  if (record.userId !== userId || record.status !== 'done')
    throw new ApiError('VALIDATION');

  // المعرّف ثابت لكل حساب ومصدر، لذلك لا تتكرر المكافأة.
  try {
    return await claims.create({
      id,
      userId,
      sourceKey,
      xp,
      localDate,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    const [saved] = await claims.list({ userId, sourceKey }).catch(() => []);
    if (saved?.xp === xp) return saved;
    throw error;
  }
}
