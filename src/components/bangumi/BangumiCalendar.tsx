import { useTranslation } from '@hooks/useTranslation';
import { useCallback, useEffect, useState } from 'react';
import { fetchCalendar } from '@/lib/bangumi/api';
import type { BangumiCalendarDay } from '@/types/bangumi';

/** Weekly broadcast calendar from Bangumi's public API (no account needed). */
export function BangumiCalendar() {
  const { t } = useTranslation();
  const [days, setDays] = useState<BangumiCalendarDay[]>([]);
  const [active, setActive] = useState(() => {
    const d = new Date().getDay();
    return d === 0 ? 7 : d;
  });
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    setLoading(true);
    setError(false);
    fetchCalendar()
      .then(setDays)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  if (loading) {
    return (
      <div className="bangumi-grid py-8" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: skeleton placeholders
          <div key={i} className="animate-pulse">
            <div className="aspect-[2/3] rounded-xl bg-muted" />
            <div className="mt-2 h-3.5 w-3/4 rounded bg-muted" />
          </div>
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex min-h-[300px] flex-col items-center justify-center gap-4 py-8">
        <p className="text-muted-foreground">{t('bangumi.error')}</p>
        <button type="button" onClick={load} className="rounded-md bg-primary px-4 py-2 text-primary-foreground text-sm">
          {t('bangumi.retry')}
        </button>
      </div>
    );
  }

  const day = days.find((d) => d.weekday.id === active);
  const items = [...(day?.items ?? [])].sort((a, b) => (b.collection?.doing ?? 0) - (a.collection?.doing ?? 0));

  return (
    <div className="bangumi-shelf space-y-5">
      <div className="index-tabs bangumi-type-tabs">
        {days.map((d) => (
          <button key={d.weekday.id} type="button" aria-pressed={active === d.weekday.id} onClick={() => setActive(d.weekday.id)}>
            {d.weekday.cn}
            <sup>{d.items.length}</sup>
          </button>
        ))}
      </div>
      {items.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">{t('bangumi.noItems')}</p>
      ) : (
        <div className="bangumi-grid">
          {items.map((item) => {
            const title = item.name_cn || item.name;
            const img = item.images?.common || item.images?.medium;
            const score = item.rating?.score;
            return (
              <a key={item.id} href={`https://bgm.tv/subject/${item.id}`} target="_blank" rel="noopener noreferrer" className="bangumi-card group">
                <div className="bangumi-poster">
                  {img ? (
                    <img src={img.replace('http://', 'https://')} alt="" width={200} height={300} loading="lazy" decoding="async" />
                  ) : (
                    <span className="flex size-full items-center justify-center text-muted-foreground text-xs">{t('bangumi.noImage')}</span>
                  )}
                </div>
                <h2 className="bangumi-title" title={title}>{title}</h2>
                <p className="bangumi-meta">
                  {item.air_date && <span>{item.air_date}</span>}
                  {score ? <span className="tabular-nums">★ {score}</span> : null}
                </p>
              </a>
            );
          })}
        </div>
      )}
      <p className="text-center text-muted-foreground text-xs">数据来自 Bangumi 公开 API</p>
    </div>
  );
}
