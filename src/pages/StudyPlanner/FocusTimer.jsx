import { Icon } from '../../components/shared/Icon.jsx';
import { Action } from '../../components/shared/PageControls.jsx';

const labels = {
  ready: ['جاهز', 'بدء المؤقت'],
  running: ['قيد التشغيل', 'إيقاف مؤقت'],
  paused: ['متوقف مؤقتًا', 'استئناف'],
  complete: ['اكتمل الوقت'],
};

// نستقبل حالة المؤقّت من الصفحة عبر props ونطلب منها إنهاء الجلسة عبر onFinish.
export function FocusTimer({ timer, session, pending, onFinish }) {
  const { phase, status, remainingSeconds, start, pause, reset } = timer;
  const running = status === 'running';
  const focus = phase === 'focus';
  // نقسم الثواني إلى دقائق وباقي ثوانٍ ونضيف صفرًا للأعداد من خانة واحدة.
  const time = [Math.floor(remainingSeconds / 60), remainingSeconds % 60]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
  const [stateLabel, action = focus ? 'بدء الاستراحة' : 'بدء التركيز'] =
    labels[status];

  return (
    <section
      id="timer"
      data-running={running}
      className="rounded-2xl border border-accent/30 bg-linear-to-br from-[#17303e] to-panel p-4 sm:p-5"
    >
      <h2 className="flex items-center gap-2 text-lg font-extrabold">
        <Icon name="hourglass_top" /> مؤقت التركيز
      </h2>
      <p className="break-words text-sm text-muted">
        {session?.translation?.ar ?? session?.title ?? 'جلسة حرة'}
      </p>
      <div className="mt-4 rounded-xl bg-inset p-4 text-center">
        <p className="text-sm text-muted">
          {focus ? 'فترة التركيز' : 'فترة الاستراحة'} · {stateLabel}
        </p>
        <output
          dir="ltr"
          aria-label="الوقت المتبقي"
          className="mx-auto my-5 grid aspect-square w-full max-w-40 place-items-center rounded-full border-4 border-accent font-mono text-3xl font-bold text-accent"
        >
          {time}
        </output>
        <div className="flex flex-wrap justify-center gap-2">
          <Action
            variant="primary"
            icon={running ? 'pause' : 'play_arrow'}
            onClick={running ? pause : start}
          >
            {action}
          </Action>
          <Action
            icon="restart_alt"
            aria-label="إعادة ضبط المؤقت"
            onClick={() => {
              if (
                status === 'ready' ||
                window.confirm('هل تريد إعادة ضبط المؤقت؟')
              )
                reset();
            }}
          />
          {status === 'complete' && focus && session && (
            <Action
              variant="primary"
              disabled={pending}
              onClick={() => onFinish(session)}
            >
              حفظ إكمال الجلسة
            </Action>
          )}
        </div>
      </div>
    </section>
  );
}
