import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { referralRequest } from '@/services/referralApi';
import styles from '@/styles/ReferralAdmin.module.css';

export default function PartnerLogin() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError('');
    const form = new FormData(event.currentTarget);
    try {
      const { token } = await referralRequest<{ token: string }>('/auth/login', null, 'POST', Object.fromEntries(form));
      await referralRequest('/referrals/partner', token);
      sessionStorage.setItem('partnerToken', token);
      await router.push('/partners');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <main className={styles.portal}><div className={styles.login}>
    <header><img src="/logo.png" alt="ORC" /><h1>Partner sign in</h1></header>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    <form className={styles.form} onSubmit={login}>
      <label>Username<input name="username" autoComplete="username" required maxLength={255} /></label>
      <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
      <button className={styles.primary} disabled={busy}>{busy ? 'Signing in...' : 'Sign in'}</button>
    </form>
  </div></main>;
}
