'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useCallback } from 'react';

function toDateStr(d: Date) {
  return d.toISOString().split('T')[0];
}

function formatDateBR(dateStr: string) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function isInRange(day: Date, start: Date | null, end: Date | null) {
  if (!start || !end) return false;
  const t = day.getTime();
  return t >= start.getTime() && t <= end.getTime();
}

const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const PRESETS = [
  { label: '7 dias', days: 7 },
  { label: '15 dias', days: 15 },
  { label: '30 dias', days: 30 },
  { label: '90 dias', days: 90 },
];

export function HistoryFilter() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const currentStart = searchParams.get('startDate') || '';
  const currentEnd = searchParams.get('endDate') || '';

  const today = new Date();
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [viewYear, setViewYear] = useState(today.getFullYear());

  const [rangeStart, setRangeStart] = useState<Date | null>(
    currentStart ? new Date(currentStart + 'T12:00:00') : null
  );
  const [rangeEnd, setRangeEnd] = useState<Date | null>(
    currentEnd ? new Date(currentEnd + 'T12:00:00') : null
  );
  const [pickState, setPickState] = useState<'start' | 'end'>('start');
  const [showCalendar, setShowCalendar] = useState(false);

  const navigate = useCallback((start: string, end: string) => {
    const q = new URLSearchParams();
    if (start) q.set('startDate', start);
    if (end) q.set('endDate', end);
    const qs = q.toString();
    router.push(`/dashboard/history${qs ? `?${qs}` : ''}`);
  }, [router]);

  const handleDayClick = (day: Date) => {
    if (pickState === 'start') {
      setRangeStart(day);
      setRangeEnd(null);
      setPickState('end');
    } else {
      if (rangeStart && day.getTime() < rangeStart.getTime()) {
        // Clicked before start — swap
        setRangeEnd(rangeStart);
        setRangeStart(day);
      } else {
        setRangeEnd(day);
      }
      setPickState('start');
    }
  };

  const handlePreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(start.getDate() - days);
    setRangeStart(start);
    setRangeEnd(end);
    setPickState('start');
    navigate(toDateStr(start), toDateStr(end));
  };

  const handleApply = () => {
    const s = rangeStart ? toDateStr(rangeStart) : '';
    const e = rangeEnd ? toDateStr(rangeEnd) : s;
    navigate(s, e);
  };

  const handleClear = () => {
    setRangeStart(null);
    setRangeEnd(null);
    setPickState('start');
    navigate('', '');
  };

  const prevMonth = () => {
    if (viewMonth === 0) { setViewMonth(11); setViewYear(viewYear - 1); }
    else setViewMonth(viewMonth - 1);
  };
  const nextMonth = () => {
    if (viewMonth === 11) { setViewMonth(0); setViewYear(viewYear + 1); }
    else setViewMonth(viewMonth + 1);
  };

  // Build calendar grid
  const firstDay = new Date(viewYear, viewMonth, 1);
  const startWeekday = firstDay.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const calendarDays: (Date | null)[] = [];
  for (let i = 0; i < startWeekday; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(new Date(viewYear, viewMonth, d));

  const hasFilter = currentStart || currentEnd;
  let summaryText = '';
  if (currentStart && currentEnd && currentStart !== currentEnd) {
    summaryText = `${formatDateBR(currentStart)} — ${formatDateBR(currentEnd)}`;
  } else if (currentStart) {
    summaryText = formatDateBR(currentStart);
  }

  return (
    <div className="card" style={{ marginBottom: '20px', padding: '20px' }}>
      {/* Presets + Calendar toggle */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        {PRESETS.map((p) => (
          <button
            key={p.days}
            onClick={() => handlePreset(p.days)}
            className="btn btn-secondary"
            style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 600, borderRadius: '20px' }}
          >
            {p.label}
          </button>
        ))}
        <button
          onClick={() => setShowCalendar(!showCalendar)}
          className={showCalendar ? 'btn btn-primary' : 'btn btn-secondary'}
          style={{ padding: '8px 16px', fontSize: '13px', fontWeight: 600, borderRadius: '20px', marginLeft: '4px' }}
        >
          📅 Personalizado
        </button>
        {summaryText && (
          <span style={{ fontSize: '13px', color: 'var(--text-muted)', marginLeft: '4px' }}>
            📅 <strong style={{ color: 'var(--text-primary)' }}>{summaryText}</strong>
          </span>
        )}
        {hasFilter && (
          <button onClick={handleClear} className="btn btn-secondary" style={{ padding: '6px 14px', fontSize: '12px', borderRadius: '20px' }}>
            ✕ Limpar
          </button>
        )}
      </div>

      {/* Calendar — collapsible */}
      {showCalendar && (
      <div style={{ marginTop: '16px' }}>
        <div style={{
          border: '1px solid var(--border-color)',
          borderRadius: '12px',
          padding: '16px',
          maxWidth: '340px',
          background: 'var(--bg-body)',
        }}>
          {/* Month nav */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <button onClick={prevMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: 'var(--text-primary)', padding: '4px 8px' }}>‹</button>
            <span style={{ fontWeight: 600, fontSize: '15px', color: 'var(--text-primary)' }}>{MONTHS[viewMonth]} {viewYear}</span>
            <button onClick={nextMonth} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px', color: 'var(--text-primary)', padding: '4px 8px' }}>›</button>
          </div>

          {/* Weekday headers */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
            {WEEKDAYS.map((wd) => (
              <div key={wd} style={{ textAlign: 'center', fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', padding: '4px 0' }}>
                {wd}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
            {calendarDays.map((day, i) => {
              if (!day) return <div key={`e-${i}`} />;

              const isToday = isSameDay(day, today);
              const isStart = rangeStart ? isSameDay(day, rangeStart) : false;
              const isEnd = rangeEnd ? isSameDay(day, rangeEnd) : false;
              const inRange = isInRange(day, rangeStart, rangeEnd);
              const isSelected = isStart || isEnd;

              let bg = 'transparent';
              let color = 'var(--text-primary)';
              let fontWeight = '400';
              let borderRadius = '8px';

              if (isSelected) {
                bg = 'var(--accent-primary)';
                color = '#fff';
                fontWeight = '700';
              } else if (inRange) {
                bg = 'rgba(99, 102, 241, 0.15)';
                borderRadius = '0';
              }

              if (isStart && inRange) borderRadius = '8px 0 0 8px';
              if (isEnd && inRange) borderRadius = '0 8px 8px 0';
              if (isStart && isEnd) borderRadius = '8px';

              return (
                <button
                  key={i}
                  onClick={() => handleDayClick(day)}
                  style={{
                    width: '100%',
                    aspectRatio: '1',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '13px',
                    fontWeight,
                    background: bg,
                    color,
                    border: isToday && !isSelected ? '1px solid var(--accent-primary)' : 'none',
                    borderRadius,
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  {day.getDate()}
                </button>
              );
            })}
          </div>

          {/* Selection hint */}
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '10px', textAlign: 'center' }}>
            {pickState === 'start' ? 'Clique para selecionar a data inicial' : 'Agora clique na data final'}
          </p>
        </div>

        {/* Apply / Close buttons */}
        <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
          <button
            onClick={() => { handleApply(); setShowCalendar(false); }}
            disabled={!rangeStart}
            className="btn btn-primary"
            style={{ padding: '0 20px', height: '36px', fontSize: '13px', opacity: rangeStart ? 1 : 0.5 }}
          >
            Aplicar
          </button>
          <button
            onClick={() => setShowCalendar(false)}
            className="btn btn-secondary"
            style={{ padding: '0 16px', height: '36px', fontSize: '13px' }}
          >
            Fechar
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
