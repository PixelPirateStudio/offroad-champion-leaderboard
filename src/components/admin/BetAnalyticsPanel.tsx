import { useEffect, useState } from 'react';
import { ArrowPathIcon } from '@heroicons/react/24/outline';
import { adminApi, BetAnalytics, BetAnalyticsRow } from '@/services/adminApi';
import styles from '@/styles/BetAnalytics.module.css';

const dateString = (date: Date) => date.toISOString().slice(0, 10);
const metrics = ['total', 'accepted', 'unaccepted', 'canceled', 'expired', 'refunded'] as const;
const labels = { total: 'Bets Created', accepted: 'Accepted', unaccepted: 'Unaccepted', canceled: 'Canceled', expired: 'Expired', refunded: 'Other / Historical Refunds' };
function range(days: number) {
  const end = new Date();
  return { start: dateString(new Date(+end - (days - 1) * 86400000)), end: dateString(end) };
}

export function BetAnalyticsPanel() {
  const [dates, setDates] = useState(() => range(7));
  const [type, setType] = useState('all');
  const [data, setData] = useState<BetAnalytics | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setData(null);
    if (!dates.start || !dates.end || dates.end < dates.start || (+new Date(dates.end) - +new Date(dates.start)) / 86400000 >= 366) {
      setError('Choose a date range of up to 366 days.'); setLoading(false); return;
    }
    adminApi.getBetAnalytics(dates.start, dates.end, type)
      .then(result => { if (active) setData(result); })
      .catch(error => { if (active) setError(error.message || 'Unable to load analytics.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [dates, type, refresh]);
  const totals = Object.fromEntries(metrics.map(key => [key, data?.daily.reduce((sum, row) => sum + row[key], 0) || 0])) as Record<typeof metrics[number], number>;
  const days = [...new Set(data?.daily.map(row => row.date))];
  const dailyTotal = (day: string, kind: BetAnalyticsRow['type']) => data?.daily.find(row => row.date === day && row.type === kind)?.total || 0;
  const max = Math.max(1, ...days.map(day => dailyTotal(day, 'open') + dailyTotal(day, 'live')));
  return <section className={styles.panel} aria-label="Bet analytics">
    <header><h2>Bet &amp; Burn Analytics</h2><span>UTC</span></header>
    <div className={styles.filters}>
      <label>From<input type="date" value={dates.start} onChange={e => setDates({ ...dates, start: e.target.value })} /></label>
      <label>Through<input type="date" value={dates.end} onChange={e => setDates({ ...dates, end: e.target.value })} /></label>
      <label>Bet Type<select value={type} onChange={e => setType(e.target.value)}><option value="all">Live &amp; Open</option><option value="live">Live</option><option value="open">Open</option></select></label>
      {[1, 7, 30].map(days => <button key={days} onClick={() => setDates(range(days))}>{days === 1 ? 'Today' : `Last ${days} Days`}</button>)}
      <button aria-label="Refresh analytics" title="Refresh analytics" disabled={loading} onClick={() => setRefresh(n => n + 1)}><ArrowPathIcon width={18} /></button>
    </div>
    {error && <p role="alert">{error}</p>}
    {loading && <p role="status">Loading analytics...</p>}
    {data && <>
      <div className={styles.metrics}>{metrics.map(key => <div key={key}><span>{labels[key]}</span><strong>{totals[key].toLocaleString()}</strong></div>)}</div>
      <p className={styles.note}>Created in the selected date range; current status as of {new Date(data.asOf).toLocaleString('en-US', { timeZone: 'UTC' })} UTC. Accepted includes later completed or refunded bets and overlaps those counts. Unaccepted means still awaiting an opponent.</p>
      <h3>Bets per Day</h3><p className={styles.legend}><span>Live</span><span>Open</span></p>
      {!totals.total && <p>No bets were created in this date range.</p>}
      <div className={styles.chart} role="img" aria-label="Daily bet creation chart. Exact counts are in the table below.">
        {days.map(day => <div key={day} className={styles.column} title={`${day}: ${dailyTotal(day, 'live')} Live, ${dailyTotal(day, 'open')} Open`}>
          <div className={styles.bar}><span style={{ height: `${dailyTotal(day, 'open') / max * 100}%` }} /><span style={{ height: `${dailyTotal(day, 'live') / max * 100}%` }} /></div><small>{day.slice(5)}</small>
        </div>)}
      </div>
      <div className={styles.table}><table><caption>Daily Breakdown</caption><thead><tr><th>Date (UTC)</th><th>Type</th>{metrics.map(key => <th key={key}>{labels[key]}</th>)}</tr></thead>
        <tbody>{data.daily.map(row => <tr key={`${row.date}-${row.type}`}><td>{row.date}</td><td>{row.type === 'live' ? 'Live' : 'Open'}</td>{metrics.map(key => <td key={key}>{row[key].toLocaleString()}</td>)}</tr>)}</tbody></table></div>
      <p className={styles.note}>Historical refunds may include expirations that were not recorded separately. Expired includes overdue unaccepted bets and recorded expiry refunds.</p>
    </>}
  </section>;
}
