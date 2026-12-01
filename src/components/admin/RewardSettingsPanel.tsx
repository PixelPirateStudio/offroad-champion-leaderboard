import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { PlusIcon, PencilSquareIcon, ArchiveBoxIcon, XMarkIcon, GiftIcon, FlagIcon, BanknotesIcon } from '@heroicons/react/24/outline';
import { adminApi } from '@/services/adminApi';
import type { RewardCampaign, RewardSettings } from './rewardTypes';
import styles from '@/styles/RewardSettings.module.css';

const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
const deliveryDefaults = { deliveries: ['cash'] as RewardSettings['deliveries'], goldCoins: 0, silverCoins: 0,
  usStateAudience: 'all' as const, usStates: [] as string[] };
function rewardAmounts(settings: RewardSettings) {
  return settings.deliveries.map(delivery => delivery === 'cash' ? `${money(settings.rewardCents)} cash` :
    `${(delivery === 'gold' ? settings.goldCoins : settings.silverCoins).toLocaleString()} ${delivery} coins`).join(' + ');
}
const message = (error: unknown) => (error as { message?: string })?.message || 'Unable to save changes. Please try again.';
function status(reward: RewardSettings) {
  if (Date.parse(reward.endsAt) <= Date.now()) return 'Ended';
  if (!reward.enabled) return 'Paused';
  return Date.parse(reward.startsAt) > Date.now() ? 'Scheduled' : 'Active';
}
function localDate(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function defaults(): RewardSettings {
  return { ...deliveryDefaults, name: '', description: '', rewardType: 'completion_bonus', currency: 'USD', raceCount: 12,
    minimumBetCents: 100, rewardCents: 150, gameMode: 'both', qualification: 'settled_win_or_lose',
    image: '/bg.jpg', startsAt: new Date().toISOString(), endsAt: new Date(Date.now() + 30 * 86400000).toISOString(),
    enabled: true, audience: 'all', countries: [], newPlayersOnly: false, oncePerPlayer: false,
    requireVerification: false, excludeActiveRewards: false, registeredFrom: null, registeredTo: null };
}

export function RewardSettingsPanel() {
  const [rows, setRows] = useState<RewardCampaign[]>([]);
  const [countries, setCountries] = useState<{ code: string; name: string }[]>([]);
  const [states, setStates] = useState<{ code: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState('All Rewards');
  const [editing, setEditing] = useState<RewardCampaign | null | undefined>(undefined);
  const [archiving, setArchiving] = useState<RewardCampaign | null>(null);
  const [busy, setBusy] = useState(false);
  const archiveDialog = useRef<HTMLDialogElement>(null);
  const [, tick] = useState(0);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [rewards, geo] = await Promise.all([adminApi.getRewards(), adminApi.getGeoRestrictions()]);
      setRows(rewards.map(row => ({ ...row, settings: { ...deliveryDefaults, ...row.settings } })));
      setCountries(geo.countries); setStates(geo.usStates);
    } catch (e) { setError(message(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); const timer = setInterval(() => tick(n => n + 1), 30000); return () => clearInterval(timer); }, [load]);
  useEffect(() => { if (archiving) archiveDialog.current?.showModal(); }, [archiving]);
  const filtered = rows.filter(row => filter === 'All Rewards' || status(row.settings) === filter);
  return <section className={styles.panel} aria-label="Reward settings">
    <div className={styles.toolbar}>
      <div className={styles.filters} aria-label="Reward status">
        {['All Rewards', 'Active', 'Scheduled', 'Ended', 'Paused'].map(name => <button key={name} aria-pressed={filter === name}
          className={filter === name ? styles.selected : ''} onClick={() => setFilter(name)}>
          {name} <span>({rows.filter(r => name === 'All Rewards' || status(r.settings) === name).length})</span>
        </button>)}
      </div>
      <button className={styles.primary} disabled={loading || !!error} onClick={() => { setNotice(''); setEditing(null); }}><PlusIcon />Create New Reward</button>
    </div>
    <p className={styles.scope}>Configuration only. Automatic reward credits are not enabled.</p>
    {notice && <p role="status" className={styles.success}>{notice}</p>}
    {error && <p role="alert" className={styles.error}>{error} <button onClick={() => void load()}>Retry</button></p>}
    {loading ? <p className={styles.empty}>Loading rewards...</p> : <div className={styles.tableScroll}><table>
      <thead><tr>{['Name', 'Status', 'Reward Type', 'Requirements', 'Reward Amount', 'Start Date', 'End Date', 'Target Audience', 'Actions'].map(h => <th key={h}>{h}</th>)}</tr></thead>
      <tbody>{filtered.map(row => <tr key={row.id}>
        <td><strong>{row.settings.name}</strong><small>{row.settings.description}</small></td>
        <td><span className={styles.badge} data-status={status(row.settings)}>{status(row.settings)}</span></td>
        <td>Completion Bonus</td><td>{row.settings.raceCount} races<small>{row.settings.gameMode === 'tournament' ? 'Tournament' : money(row.settings.minimumBetCents) + ' minimum bet'}</small></td>
        <td><strong>{rewardAmounts(row.settings)}</strong></td>
        <td>{new Date(row.settings.startsAt).toLocaleDateString()}<small>{new Date(row.settings.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></td>
        <td>{new Date(row.settings.endsAt).toLocaleDateString()}<small>{new Date(row.settings.endsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></td>
        <td>{row.settings.audience === 'all' ? 'All Countries' : `${row.settings.countries.length} ${row.settings.audience === 'blocked' ? 'excluded' : 'selected'}`}
          {row.settings.usStateAudience !== 'all' && <small>{row.settings.usStates.length} U.S. states {row.settings.usStateAudience === 'blocked' ? 'excluded' : 'selected'}</small>}</td>
        <td><div className={styles.actions}><button title={`Edit ${row.settings.name}`} aria-label={`Edit ${row.settings.name}`} onClick={() => setEditing(row)}><PencilSquareIcon /></button>
          <button title={`Archive ${row.settings.name}`} aria-label={`Archive ${row.settings.name}`} onClick={() => setArchiving(row)}><ArchiveBoxIcon /></button></div></td>
      </tr>)}</tbody>
    </table>{!filtered.length && <div className={styles.empty}><GiftIcon /><h2>{rows.length ? 'No matching rewards' : 'No rewards yet'}</h2></div>}</div>}
    {editing !== undefined && <RewardEditor current={editing} countries={countries} states={states} close={() => setEditing(undefined)}
      saved={row => { setRows(old => [row, ...old.filter(r => r.id !== row.id)]); setEditing(undefined); setNotice('Reward settings saved.'); }} />}
    <dialog ref={archiveDialog} className={styles.confirm} onCancel={e => { if (busy) e.preventDefault(); else setArchiving(null); }}>
      <h2>Archive reward?</h2><p>{archiving?.settings.name} will be removed from the list. Its history will be retained.</p>
      <div className={styles.footer}><button disabled={busy} onClick={() => { archiveDialog.current?.close(); setArchiving(null); }}>Cancel</button>
        <button className={styles.danger} disabled={busy} onClick={async () => {
          if (!archiving) return; setBusy(true);
          try { await adminApi.archiveReward(archiving); setRows(old => old.filter(r => r.id !== archiving.id)); archiveDialog.current?.close(); setArchiving(null); setNotice('Reward archived.'); }
          catch (e) { setError(message(e)); archiveDialog.current?.close(); setArchiving(null); }
          finally { setBusy(false); }
        }}>{busy ? 'Archiving...' : 'Archive Reward'}</button></div>
    </dialog>
  </section>;
}

function RewardEditor({ current, countries, states, close, saved }: {
  current: RewardCampaign | null; countries: { code: string; name: string }[];
  states: { code: string; name: string }[];
  close: () => void; saved: (row: RewardCampaign) => void;
}) {
  const [draft, setDraft] = useState<RewardSettings>(() => current?.settings || defaults());
  const [start, setStart] = useState(() => localDate(draft.startsAt));
  const [end, setEnd] = useState(() => localDate(draft.endsAt));
  const [minimum, setMinimum] = useState((draft.minimumBetCents / 100).toFixed(2));
  const [amount, setAmount] = useState((draft.rewardCents / 100).toFixed(2));
  const [immediate, setImmediate] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [dateRule, setDateRule] = useState(!!draft.registeredFrom);
  const [from, setFrom] = useState(draft.registeredFrom ? localDate(draft.registeredFrom) : '');
  const [to, setTo] = useState(draft.registeredTo ? localDate(draft.registeredTo) : '');
  const [search, setSearch] = useState('');
  const [stateSearch, setStateSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const change = <K extends keyof RewardSettings>(key: K, value: RewardSettings[K]) => setDraft(old => ({ ...old, [key]: value }));
  const dismiss = () => { if (!busy && !uploading) close(); };
  const includesUS = draft.audience === 'all' || (draft.audience === 'selected' ? draft.countries.includes('US') : !draft.countries.includes('US'));
  return <dialog ref={dialog} className={styles.dialog} onCancel={event => { event.preventDefault(); dismiss(); }} aria-labelledby="reward-editor-title">
    <form onSubmit={async event => {
      event.preventDefault(); setError('');
      if ((draft.deliveries.includes('cash') && !/^\d+(\.\d{1,2})?$/.test(amount)) || !/^\d+(\.\d{1,2})?$/.test(minimum)) { setError('Enter dollar amounts with at most two decimal places.'); return; }
      if (!draft.deliveries.length) { setError('Select at least one reward delivery.'); return; }
      if (includesUS && draft.usStateAudience !== 'all' && !draft.usStates.length) { setError('Select at least one U.S. state.'); return; }
      if (draft.audience !== 'all' && !draft.countries.length) { setError('Select at least one country.'); return; }
      const startsAt = immediate ? new Date().toISOString() : new Date(start).toISOString();
      const endsAt = new Date(end).toISOString();
      if (endsAt <= startsAt) { setError('End date must be after the start date.'); return; }
      if (dateRule && (!from || !to || to <= from)) { setError('Select a valid registration date range.'); return; }
      setBusy(true);
      try { saved(await adminApi.saveReward({ ...draft, startsAt, endsAt,
        minimumBetCents: Math.round(Number(minimum) * 100), rewardCents: draft.deliveries.includes('cash') ? Math.round(Number(amount) * 100) : 0,
        goldCoins: draft.deliveries.includes('gold') ? draft.goldCoins : 0,
        silverCoins: draft.deliveries.includes('silver') ? draft.silverCoins : 0,
        usStateAudience: includesUS ? draft.usStateAudience : 'all',
        usStates: includesUS && draft.usStateAudience !== 'all' ? draft.usStates : [],
        countries: draft.audience === 'all' ? [] : draft.countries,
        registeredFrom: dateRule ? new Date(from).toISOString() : null,
        registeredTo: dateRule ? new Date(to).toISOString() : null,
      }, current || undefined)); } catch (e) { setError(message(e)); } finally { setBusy(false); }
    }}>
      <header className={styles.header}><div><h2 id="reward-editor-title">{current ? 'Edit Reward' : 'Create New Reward'}</h2><p>Bet &amp; Burn</p></div>
        <button type="button" title="Close" aria-label="Close reward editor" disabled={busy} onClick={dismiss}><XMarkIcon /></button></header>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      <fieldset disabled={busy || uploading} className={styles.editor}>
        <div className={styles.main}>
          <div className={styles.two}><label>Reward Name<input autoFocus required maxLength={50} value={draft.name} onChange={e => change('name', e.target.value)} /><small>{draft.name.length}/50</small></label>
            <label>Reward Type<select value={draft.rewardType} onChange={() => {}}><option value="completion_bonus">Completion Bonus</option></select></label></div>
          <label>Description<textarea required maxLength={200} rows={3} value={draft.description} onChange={e => change('description', e.target.value)} /><small>{draft.description.length}/200</small></label>
          <label>Image<select value={draft.image} onChange={e => change('image', e.target.value)}><option value="/bg.jpg">Off-road racing</option><option value="/assets/logo.png">ORC logo</option>{draft.image.startsWith('/api/') && <option value={draft.image}>Custom image</option>}</select></label>
          <label>Upload Custom Image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e => {
            const file = e.target.files?.[0]; e.target.value = ''; if (!file) return;
            if (file.size > 5 * 1024 * 1024) { setError('Image must be 5 MB or smaller.'); return; }
            setUploading(true); setError('');
            try { const result = await adminApi.uploadRewardImage(file); change('image', result.image); }
            catch (error) { setError(message(error)); } finally { setUploading(false); }
          }} /><small>JPEG, PNG or WebP. Up to 5 MB and 16 megapixels. Public reward artwork only.</small></label>
          {uploading && <p role="status">Uploading image...</p>}
          <h3>Requirements</h3><div className={styles.three}>
            <label>Number of Races<input required type="number" min={1} max={100000} step={1} value={draft.raceCount || ''} onChange={e => change('raceCount', Number(e.target.value))} /></label>
            <label>Minimum Bet (USD)<input disabled={draft.gameMode === 'tournament'} required type="number" min="0.01" max="1000000" step="0.01" value={minimum} onChange={e => setMinimum(e.target.value)} /></label>
            <label>Eligible Game Mode<select value={draft.gameMode} onChange={e => {
              const mode = e.target.value as RewardSettings['gameMode'];
              const tournament = mode === 'tournament';
              const switchProgram = tournament !== (draft.gameMode === 'tournament');
              setDraft({ ...draft, gameMode: mode, qualification: tournament ? 'validated_tournament' : 'settled_win_or_lose',
                raceCount: switchProgram ? (tournament ? 400 : 12) : draft.raceCount });
              if (switchProgram) { setMinimum(tournament ? '0.00' : '1.00'); setAmount(tournament ? '5.00' : '1.50'); }
            }}><option value="both">Open &amp; Live Bets</option><option value="open">Open Bets</option><option value="live">Live Bets</option><option value="tournament">Tournament races</option></select></label>
          </div><p className={styles.note}>{draft.gameMode === 'tournament' ? 'Validated tournament races. No wager required.' : 'Settled bets, win or lose. Cancelled, refunded, and expired bets excluded.'}</p>
          <h3>Reward Delivery</h3>
          <div className={styles.three}>{(['cash', 'gold', 'silver'] as const).map(delivery => <div key={delivery}>
            <label className={styles.check}><input type="checkbox" checked={draft.deliveries.includes(delivery)}
              onChange={e => change('deliveries', e.target.checked ? [...draft.deliveries, delivery] : draft.deliveries.filter(value => value !== delivery))} />
              {delivery === 'cash' ? 'Cash Bonus' : delivery === 'gold' ? 'Gold Coins' : 'Silver Coins'}</label>
            {draft.deliveries.includes(delivery) && (delivery === 'cash' ?
              <label>Cash Amount (USD)<input required type="number" min="0.01" max="1000000" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} /></label> :
              <label>{delivery === 'gold' ? 'Gold' : 'Silver'} Coin Amount<input required type="number" min={1} max={100000000} step={1}
                value={(delivery === 'gold' ? draft.goldCoins : draft.silverCoins) || ''}
                onChange={e => change(delivery === 'gold' ? 'goldCoins' : 'silverCoins', Number(e.target.value))} /></label>)}
          </div>)}</div>
          <h3>Schedule</h3><p className={styles.note}>Timezone: {Intl.DateTimeFormat().resolvedOptions().timeZone}</p><div className={styles.two}>
            <label>Start Date<input required={!immediate} disabled={immediate} type="datetime-local" value={start} onChange={e => setStart(e.target.value)} /></label>
            <label>End Date<input required type="datetime-local" value={end} onChange={e => setEnd(e.target.value)} /></label>
          </div>
          {!current && <label className={styles.check}><input type="checkbox" checked={immediate} onChange={e => setImmediate(e.target.checked)} />Start immediately</label>}
          <label className={styles.check}><input type="checkbox" checked={draft.enabled} onChange={e => change('enabled', e.target.checked)} />Campaign enabled</label>
        </div>
        <aside className={styles.side}><h3>Target Audience</h3>
          <fieldset className={styles.audience}><legend>Geographic Availability</legend>{(['all', 'selected', 'blocked'] as const).map(value => <label className={styles.check} key={value}>
            <input type="radio" name="audience" checked={draft.audience === value} onChange={() => change('audience', value)} />{value === 'all' ? 'All Countries' : value === 'selected' ? 'Selected Countries' : 'Excluded Countries'}</label>)}</fieldset>
          {draft.audience !== 'all' && <div className={styles.countryPicker}><input aria-label="Search countries" placeholder="Search countries" value={search} onChange={e => setSearch(e.target.value)} />
            <div>{countries.filter(c => `${c.name} ${c.code}`.toLowerCase().includes(search.toLowerCase())).map(c => <label key={c.code} className={styles.check}>
              <input type="checkbox" checked={draft.countries.includes(c.code)} onChange={e => change('countries', e.target.checked ? [...draft.countries, c.code] : draft.countries.filter(code => code !== c.code))} />{c.name}</label>)}</div><small>{draft.countries.length} selected</small></div>}
          {includesUS && <>
            <fieldset className={styles.audience}><legend>United States</legend>
              {(['all', 'selected', 'blocked'] as const).map(value => <label className={styles.check} key={value}>
                <input type="radio" name="usStates" checked={draft.usStateAudience === value} onChange={() => change('usStateAudience', value)} />
                {value === 'all' ? 'All U.S. States' : value === 'selected' ? 'Selected U.S. States' : 'Excluded U.S. States'}</label>)}
            </fieldset>
            {draft.usStateAudience !== 'all' && <div className={styles.countryPicker}>
              <input aria-label="Search U.S. states" placeholder="Search U.S. states" value={stateSearch} onChange={e => setStateSearch(e.target.value)} />
              <div>{states.filter(s => `${s.name} ${s.code}`.toLowerCase().includes(stateSearch.toLowerCase())).map(s => <label key={s.code} className={styles.check}>
                <input type="checkbox" checked={draft.usStates.includes(s.code)} onChange={e => change('usStates', e.target.checked ? [...draft.usStates, s.code] : draft.usStates.filter(code => code !== s.code))} />{s.name}</label>)}</div>
              <small>{draft.usStates.length} selected. Other eligible countries are unchanged.</small>
            </div>}
          </>}
          <h3>Additional Rules</h3>
          {([['newPlayersOnly', 'New players only'], ['oncePerPlayer', 'Limit to one reward per player'], ['requireVerification', 'Require account verification'], ['excludeActiveRewards', 'Exclude players with active rewards']] as const).map(([key, label]) =>
            <label className={styles.check} key={key}><input type="checkbox" checked={draft[key]} onChange={e => change(key, e.target.checked)} />{label}</label>)}
          <label className={styles.check}><input type="checkbox" checked={dateRule} onChange={e => setDateRule(e.target.checked)} />Players registered in a date range</label>
          {dateRule && <div className={styles.two}><label>Registered From<input type="datetime-local" required value={from} onChange={e => setFrom(e.target.value)} /></label><label>Registered To<input type="datetime-local" required value={to} onChange={e => setTo(e.target.value)} /></label></div>}
          <h3>Player Preview</h3><div className={styles.preview}>
            <Image src={adminApi.rewardImageUrl(draft.image)} unoptimized alt="Reward artwork" width={480} height={240} className={styles.previewImage} />
            <strong>{draft.name || 'Your reward name'}</strong><p>{draft.description || 'Reward description'}</p>
            <p><FlagIcon />{draft.raceCount || 0} {draft.gameMode === 'tournament' ? 'tournament' : 'settled'} races</p>{draft.gameMode !== 'tournament' && <p><BanknotesIcon />{money(Math.round(Number(minimum || 0) * 100))} minimum bet</p>}<p><GiftIcon />{rewardAmounts({ ...draft, rewardCents: Math.round(Number(amount || 0) * 100) }) || 'No reward selected'}</p>
          </div>
        </aside>
      </fieldset>
      <footer className={styles.footer}><span>Settings only. No wallet credits are issued.</span><button type="button" disabled={busy || uploading} onClick={dismiss}>Cancel</button><button className={styles.primary} disabled={busy || uploading}>{busy ? 'Saving...' : current ? 'Save Changes' : 'Create Reward'}</button></footer>
    </form>
  </dialog>;
}
