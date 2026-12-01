import type { ReferralLink, ReferralReport as Report } from '@/services/referralApi';
import styles from '@/styles/ReferralAdmin.module.css';

export function ReferralReport({ report, links, onPage, busy }: { report: Report; links: ReferralLink[]; onPage: (offset: number) => void; busy: boolean }) {
  return <>
    <dl className={styles.metrics}>
      <div><dt>Attributed registrations</dt><dd>{report.registrations}</dd></div>
      <div><dt>Players qualified for $1.50 (12 Bet &amp; Burn races at $1+)</dt><dd>{report.successful}</dd></div>
      <div><dt>Players qualified for $5 (400 tournament races)</dt><dd>{report.tournamentQualified}</dd></div>
    </dl>
    <div className={styles.sectionHeading}><h2>Campaign breakdown</h2></div>
    <div className={styles.tableScroll}><table><thead><tr><th>Link</th><th>Source / Campaign</th><th>Registrations</th><th>Successful referrals</th><th>Tournament milestones</th></tr></thead>
      <tbody>{links.map(link => { const counts = report.breakdown.find(row => row.linkId === link.id); return <tr key={link.id}>
        <td>{link.name}</td><td>{link.source}<small>{link.campaign}</small></td><td>{counts?.registrations || 0}</td>
        <td>{counts?.successful || 0}</td><td>{counts?.tournamentQualified || 0}</td></tr>; })}
        {!links.length && <tr><td colSpan={5} className={styles.empty}>No campaigns yet.</td></tr>}
      </tbody></table></div>
    <div className={styles.sectionHeading}><h2>Player progress</h2><span>Rewards pending approval</span></div>
    <div className={styles.tableScroll}><table><thead><tr>
      {['Player', 'Referral link', 'Registered', 'Bet & Burn', 'Tournament', 'Status'].map(label => <th key={label}>{label}</th>)}
    </tr></thead><tbody>{report.rows.length ? report.rows.map(row => <tr key={row.id}>
      <td>{row.username || 'Pending qualification'}{row.email && <small>{row.email}</small>}</td>
      <td>{links.find(link => link.id === row.linkId)?.name || 'Referral'}</td>
      <td>{new Date(row.createdAt).toLocaleDateString()}</td>
      <td>{row.betRaces} / 12{row.successful && <small>$1.50 player reward pending</small>}</td>
      <td>{row.tournamentRaces} / 400{row.tournamentQualified && <small>$5 player reward pending</small>}</td>
      <td>{row.status === 'on_hold' ? 'On hold' : row.status === 'qualified_pending_review' ? 'Qualified - pending review' : 'In progress'}</td>
    </tr>) : <tr><td colSpan={6} className={styles.empty}>No attributed players yet.</td></tr>}</tbody></table></div>
    <div className={styles.pagination}><span>{report.registrations ? `${report.offset + 1}-${Math.min(report.offset + report.limit, report.registrations)} of ${report.registrations}` : '0 results'}</span>
      <button disabled={busy || report.offset === 0} onClick={() => onPage(Math.max(0, report.offset - report.limit))}>Previous</button>
      <button disabled={busy || report.offset + report.limit >= report.registrations} onClick={() => onPage(report.offset + report.limit)}>Next</button>
    </div>
  </>;
}
