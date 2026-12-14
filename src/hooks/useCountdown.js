import { useEffect, useState } from 'react';

// نتحقق من صحة التاريخ لأن JavaScript قد يصحّح تاريخًا غير موجود تلقائيًا.
function getTargetTime(targetIso) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(targetIso))
    return NaN;

  const date = new Date(targetIso);
  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 19) !== targetIso.slice(0, 19)
  ) {
    return NaN;
  }
  return date.getTime();
}

// نحوّل فرق الوقت إلى أيام وساعات ودقائق وثوانٍ دون إظهار قيمة سالبة.
export function countdownSnapshot(targetIso, now, enabled = true) {
  const deadline = getTargetTime(targetIso);
  let remainingSeconds = 0;
  let status = 'pending';
  if (enabled && targetIso != null) {
    if (Number.isFinite(deadline)) {
      remainingSeconds = Math.max(0, Math.ceil((deadline - now) / 1000));
      status = remainingSeconds > 0 ? 'running' : 'elapsed';
    } else {
      status = 'invalid';
    }
  }

  return {
    remainingSeconds,
    days: Math.floor(remainingSeconds / 86_400),
    hours: Math.floor((remainingSeconds % 86_400) / 3_600),
    minutes: Math.floor((remainingSeconds % 3_600) / 60),
    seconds: remainingSeconds % 60,
    status,
  };
}

// نحفظ الوقت الحالي في useState حتى تتجدد الأرقام المعروضة عند تغيّره.
export function useCountdown(targetIso, { enabled = true } = {}) {
  const [now, setNow] = useState(Date.now);
  const deadline = getTargetTime(targetIso);

  useEffect(() => {
    if (!enabled || !Number.isFinite(deadline)) return undefined;

    // نحسب الفرق من موعد الامتحان نفسه حتى يبقى العد صحيحًا بعد عودة التبويب.
    let interval;
    function updateClock() {
      const currentTime = Date.now();
      setNow(currentTime);
      if (currentTime >= deadline) clearInterval(interval);
    }

    // نوقف التحديثات عند بلوغ الموعد وننظّف المؤقّت عند تغيّر الموعد أو مغادرة الصفحة.
    if (deadline > Date.now()) interval = setInterval(updateClock, 1000);
    updateClock();
    return () => clearInterval(interval);
  }, [deadline, enabled]);

  return { ...countdownSnapshot(targetIso, now, enabled), now };
}
