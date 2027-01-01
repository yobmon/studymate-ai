import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';

export default function ExamTimer({ durationMinutes, onExpire }) {
  const [secondsLeft, setSecondsLeft] = useState(durationMinutes * 60);
  const onExpireRef = useRef(onExpire);
  const expiredRef = useRef(false);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    setSecondsLeft(durationMinutes * 60);
    expiredRef.current = false;
  }, [durationMinutes]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!expiredRef.current) {
            expiredRef.current = true;
            setTimeout(() => onExpireRef.current?.(), 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [durationMinutes]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const isLow = secondsLeft <= 120;
  const isWarning = secondsLeft > 120 && secondsLeft <= 300;

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono text-[13px] font-semibold tabular-nums border transition-colors ${
        isLow
          ? 'bg-danger-soft border-danger-border text-danger animate-pulse'
          : isWarning
          ? 'bg-warning-soft border-warning-border text-warning'
          : 'bg-canvas border-line text-ink-strong'
      }`}
      aria-live="off"
    >
      <Clock className="h-3.5 w-3.5 shrink-0" />
      <span>
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </span>
    </div>
  );
}
