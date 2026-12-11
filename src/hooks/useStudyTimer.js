import { useCallback, useEffect, useRef, useState } from 'react';

function clock(phase, status, remainingSeconds) {
  const deadline =
    status === 'running' ? Date.now() + remainingSeconds * 1000 : null;
  return { phase, status, remainingSeconds, deadline };
}

function stop(current, status) {
  const remainingSeconds = Math.max(
    0,
    Math.ceil((current.deadline - Date.now()) / 1000),
  );
  if (remainingSeconds && status === 'running')
    return { ...current, remainingSeconds };
  return clock(
    current.phase,
    remainingSeconds ? status : 'complete',
    remainingSeconds,
  );
}

export function useStudyTimer(
  { focusMinutes, breakMinutes, selection },
  autoStart = false,
) {
  const [timer, setTimer] = useState(() =>
    clock('focus', autoStart ? 'running' : 'ready', focusMinutes * 60),
  );
  const previous = useRef({ selection, focusMinutes, breakMinutes });
  const { deadline } = timer;

  useEffect(() => {
    const old = previous.current;
    if (
      old.selection === selection &&
      old.focusMinutes === focusMinutes &&
      old.breakMinutes === breakMinutes
    )
      return;
    const start = old.selection !== selection && autoStart;
    previous.current = { selection, focusMinutes, breakMinutes };
    setTimer(clock('focus', start ? 'running' : 'ready', focusMinutes * 60));
  }, [selection, focusMinutes, breakMinutes, autoStart]);

  useEffect(() => {
    if (deadline === null) return;
    const interval = setInterval(() => {
      setTimer((current) =>
        current.deadline === deadline ? stop(current, 'running') : current,
      );
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  function nextPhase(current, status) {
    const phase = current.phase === 'focus' ? 'break' : 'focus';
    const minutes = phase === 'focus' ? focusMinutes : breakMinutes;
    return clock(phase, status, minutes * 60);
  }

  function start() {
    setTimer((current) => {
      if (current.status === 'running') return current;
      if (current.status === 'complete') return nextPhase(current, 'running');
      return clock(current.phase, 'running', current.remainingSeconds);
    });
  }

  const pause = useCallback(() => {
    setTimer((current) =>
      current.deadline === null ? current : stop(current, 'paused'),
    );
  }, []);

  const { phase, status, remainingSeconds } = timer;
  return {
    phase,
    status,
    remainingSeconds,
    start,
    pause,
    reset: () => setTimer(clock('focus', 'ready', focusMinutes * 60)),
    skip: () => setTimer((current) => nextPhase(current, 'paused')),
  };
}
