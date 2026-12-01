import { FormEvent, useState } from 'react';
import { useRouter } from 'next/router';
import { referralRequest } from '@/services/referralApi';
import styles from '@/styles/ReferralAdmin.module.css';

export default function Join() {
  const router = useRouter();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const code = typeof router.query.ref === 'string' ? router.query.ref : '';
  const validCode = router.query.ref === undefined || /^[a-f0-9]{32}$/.test(code);
  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!router.isReady || !validCode || busy) return;
    setBusy(true); setError('');
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await referralRequest('/users', null, 'POST', { ...values, type: 'username', ...(code ? { referralCode: code } : {}) });
      setDone(true);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <main className={styles.portal}><div className={styles.login}>
    <header><img src="/logo.png" alt="ORC" /><h1>Join Offroad Champion</h1></header>
    {done ? <p role="status">Account created. Sign in with this username in the game to begin racing. <a href="/login">Website sign in</a></p> : <>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {!validCode && <p role="alert" className={styles.error}>This referral link is invalid.</p>}
      <form className={styles.form} onSubmit={register}>
        <label>Name<input name="name" autoComplete="name" required maxLength={100} /></label>
        <label>Username<input name="username" autoComplete="username" minLength={4} maxLength={100} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" required maxLength={255} /></label>
        <label>Password<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required /></label>
        {code && <p className={styles.notice}>Your race progress is shared with the referring partner. Your username and email will be shared when you complete the referral requirement.</p>}
        <button className={styles.primary} disabled={busy || !router.isReady || !validCode}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </>}
  </div></main>;
}
