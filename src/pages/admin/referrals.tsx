import { FormEvent, useCallback, useEffect, useState } from 'react';
import { ArrowPathIcon, ClipboardDocumentIcon } from '@heroicons/react/24/outline';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { ReferralReport } from '@/components/admin/ReferralReport';
import { useRequireAdmin } from '@/contexts/AdminAuthContext';
import { referralRequest, referralUrl, ReferralAdminData } from '@/services/referralApi';
import styles from '@/styles/ReferralAdmin.module.css';

export default function ReferralsPage() {
  const { isLoading, isAuthenticated } = useRequireAdmin();
  const [tab, setTab] = useState('overview');
  const [data, setData] = useState<ReferralAdminData>();
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [offset, setOffset] = useState(0);
  const load = useCallback(async () => {
    if (!isAuthenticated) return;
    setBusy(true); setError('');
    try { setData(await referralRequest<ReferralAdminData>(`/referrals/admin?offset=${offset}`, localStorage.getItem('adminToken'))); }
    catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }, [isAuthenticated, offset]);
  useEffect(() => { void load(); }, [load]);
  async function save(path: string, body: unknown, method = 'POST') {
    setBusy(true); setError(''); setNotice('');
    try {
      await referralRequest(`/referrals/admin/${path}`, localStorage.getItem('adminToken'), method, body);
      await load(); setNotice('Saved.'); return true;
    } catch (err) { setError((err as Error).message); return false; }
    finally { setBusy(false); }
  }
  async function create(event: FormEvent<HTMLFormElement>, path: string) {
    event.preventDefault(); const form = event.currentTarget;
    if (await save(path, Object.fromEntries(new FormData(form)))) form.reset();
  }
  if (isLoading || !isAuthenticated) return <AdminLayout><p role="status">Loading...</p></AdminLayout>;
  return <AdminLayout>
    <header className={styles.heading}><div><h1>Referrals &amp; Acquisition</h1><p>Partners, campaigns, and player progress</p></div>
      <button className={styles.iconButton} onClick={load} disabled={busy} title="Refresh referrals" aria-label="Refresh referrals"><ArrowPathIcon /></button></header>
    <section className={styles.panel}>
      <nav className={styles.tabs} aria-label="Referral views">{[['overview', 'Overview'], ['links', 'Referral Links'], ['partners', 'Partners']].map(([id, label]) =>
        <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</nav>
      <p className={styles.notice}>Qualifying races are tracked here. Rewards are not paid automatically.</p>
      {error && <p role="alert" className={styles.error}>{error}</p>}{notice && <p role="status">{notice}</p>}
      {!data && !error && <p role="status">Loading referrals...</p>}
      {data && tab === 'overview' && <ReferralReport report={data.report} links={data.links} onPage={setOffset} busy={busy} />}
      {data && tab === 'partners' && <>
        <div className={styles.sectionHeading}><h2>Partner access</h2><a href="/partners/login" target="_blank" rel="noreferrer">Partner sign in</a></div>
        <form className={styles.form} onSubmit={e => create(e, 'partners')}>
          <label>Existing player username<input name="username" required maxLength={255} autoComplete="off" /></label>
          <label>Partner name<input name="name" required maxLength={100} /></label>
          <button className={styles.primary} disabled={busy}>Grant partner access</button>
        </form>
        <div className={styles.tableScroll}><table><thead><tr><th>Partner</th><th>Status</th><th>Access</th></tr></thead><tbody>
          {data.partners.map(p => <tr key={p.id}><td>{p.name}</td><td>{p.enabled ? 'Enabled' : 'Disabled'}</td><td>
            <button disabled={busy} onClick={() => save(`partners/${p.id}`, { enabled: !p.enabled }, 'PATCH')}>{p.enabled ? 'Disable' : 'Enable'}</button>
          </td></tr>)}{!data.partners.length && <tr><td colSpan={3} className={styles.empty}>No partners yet.</td></tr>}
        </tbody></table></div>
      </>}
      {data && tab === 'links' && <>
        <div className={styles.sectionHeading}><h2>Referral links</h2></div>
        <form className={styles.form} onSubmit={e => create(e, 'links')}>
          <label>Partner<select name="partnerId" required defaultValue=""><option value="" disabled>Select a partner</option>{data.partners.filter(p => p.enabled).map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label>Link name<input name="name" maxLength={100} required /></label>
          <label>Source<input name="source" maxLength={50} required placeholder="e.g. Newsletter" /></label>
          <label>Campaign<input name="campaign" maxLength={100} required /></label>
          <button className={styles.primary} disabled={busy || !data.partners.some(p => p.enabled)}>Create link</button>
        </form>
        <div className={styles.tableScroll}><table><thead><tr>{['Name', 'Source / Campaign', 'Partner', 'Link', 'Status'].map(label => <th key={label}>{label}</th>)}</tr></thead><tbody>
          {data.links.map(link => <tr key={link.id}><td>{link.name}</td><td>{link.source}<small>{link.campaign}</small></td>
            <td>{data.partners.find(p => p.id === link.partnerId)?.name}</td><td><button className={styles.iconButton} title="Copy referral link" aria-label={`Copy ${link.name} referral link`} onClick={async () => {
              try { await navigator.clipboard.writeText(referralUrl(link.code)); setNotice('Link copied.'); } catch { setError('Clipboard unavailable. Open the registration link to copy its address.'); }
            }}><ClipboardDocumentIcon /></button><a href={referralUrl(link.code)} target="_blank" rel="noreferrer">Open</a></td>
            <td><button disabled={busy} onClick={() => save(`links/${link.id}`, { enabled: !link.enabled }, 'PATCH')}>{link.enabled ? 'Disable' : 'Enable'}</button></td></tr>)}
          {!data.links.length && <tr><td colSpan={5} className={styles.empty}>No referral links yet.</td></tr>}
        </tbody></table></div>
      </>}
    </section>
  </AdminLayout>;
}
