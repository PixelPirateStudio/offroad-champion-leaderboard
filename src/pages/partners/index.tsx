import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { ArrowPathIcon } from '@heroicons/react/24/outline';
import { referralRequest, referralUrl, ReferralPartnerData } from '@/services/referralApi';
import { ReferralReport } from '@/components/admin/ReferralReport';
import styles from '@/styles/ReferralAdmin.module.css';

export default function PartnerDashboard() {
  const router = useRouter();
  const [data, setData] = useState<ReferralPartnerData>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);
  const load = useCallback(async () => {
    const token = sessionStorage.getItem('partnerToken');
    if (!token) { void router.replace('/partners/login'); return; }
    setBusy(true); setError('');
    try { setData(await referralRequest<ReferralPartnerData>(`/referrals/partner?offset=${offset}`, token)); }
    catch (err) { setData(undefined); setError((err as Error).message); }
    finally { setBusy(false); }
  }, [offset, router]);
  useEffect(() => { void load(); }, [load]);
  return <main className={styles.portal}><div className={styles.portalInner}>
    <header><img src="/logo.png" alt="ORC" /><h1>{data?.partner.name || 'Partner dashboard'}</h1><div>
      <button className={styles.iconButton} disabled={busy} onClick={load} aria-label="Refresh referrals" title="Refresh referrals"><ArrowPathIcon /></button>
      <button onClick={() => { sessionStorage.removeItem('partnerToken'); void router.replace('/partners/login'); }}>Sign out</button>
    </div></header>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {busy && !data && <p role="status">Loading...</p>}
    {data && <>
      <p className={styles.notice}>Rewards are pending approval. No payments have been issued.</p>
      <ReferralReport report={data.report} links={data.links} onPage={setOffset} busy={busy} />
      <div className={styles.sectionHeading}><h2>Your referral links</h2></div>
      <div className={styles.tableScroll}><table><thead><tr><th>Name</th><th>Campaign</th><th>Status</th><th>Registration link</th></tr></thead>
        <tbody>{data.links.map(link => <tr key={link.id}><td>{link.name}</td><td>{link.campaign}</td><td>{link.enabled ? 'Active' : 'Disabled'}</td>
          <td><a href={referralUrl(link.code)}>{referralUrl(link.code)}</a></td></tr>)}{!data.links.length && <tr><td colSpan={4}>No links assigned.</td></tr>}</tbody></table></div>
    </>}
  </div></main>;
}
