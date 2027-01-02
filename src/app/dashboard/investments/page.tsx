import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { inr } from '@/lib/format';
import { ASSET_TYPES, assetLabel, loadInvestmentSummary } from '@/lib/investments';
import {
  addInvestment,
  addContribution,
  updateInvestment,
  toggleInvestment,
  setCurrentValue,
  setTracking,
  stopTracking,
} from './actions';
import DeleteInvButton from './DeleteInvButton';
import WithdrawBlock from './WithdrawBlock';
import HistoryBlock from './HistoryBlock';
import RefreshButton from './RefreshButton';
import PriceStrip from './PriceStrip';
import SchemePicker from './SchemePicker'; // Restored missing import
import { InvestmentLine, InvestmentBars, AllocationPie } from './GrowthCharts';

const pct = (n: number) => `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;

export default async function InvestmentsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

  // catch-up: process any SIP that is due and was missed
  if (user) {
    try {
      await createAdminClient().rpc('process_due_sips', {
        p_today: today,
        p_user: user.id,
      });
    } catch (e) {
      console.error('SIP catch-up failed:', e);
    }
  }

  const [{ data: wallets }, summary] = await Promise.all([
    supabase.from('wallets').select('id, name').order('created_at'),
    loadInvestmentSummary(supabase, today),
  ]);

  const { investments, rows, totalInvested, totalValue, totalGain, totalPct, totalRealized } =
    summary;

  const monthlyTotal = investments
    .filter((i) => i.active)
    .reduce((s, i) => s + Number(i.monthly_amount), 0);

  const hasTracked = investments.some((i) => i.scheme_code);

  const walletOptions = (wallets ?? []).map((w) => (
    <option key={w.id} value={w.id}>
      {w.name}
    </option>
  ));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Investments</h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-black text-white rounded-2xl p-4">
          <p className="text-xs opacity-70">Total invested</p>
          <p className="text-xl font-bold">{inr(totalInvested)}</p>
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">Current value</p>
          <p className="text-xl font-bold">{inr(totalValue)}</p>
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">Profit / Loss</p>
          <p className={`text-xl font-bold ${totalGain >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {inr(totalGain)}
          </p>
          <p className={`text-xs ${totalGain >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {pct(totalPct)}
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow p-4">
          <p className="text-xs text-gray-500">Monthly SIP (active)</p>
          <p className="text-xl font-bold">{inr(monthlyTotal)}</p>
        </div>
      </div>

      <p className="text-sm text-gray-600">
        Realized profit/loss from withdrawals:{' '}
        <b className={totalRealized >= 0 ? 'text-green-600' : 'text-red-600'}>
          {inr(totalRealized)}
        </b>
      </p>

      {investments.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow">
          {hasTracked ? (
            <>
              <RefreshButton label="Refresh all prices" />
              <p className="text-xs text-gray-500">
                Fetches the latest NAV for your auto-tracked funds. The graph keeps one value per
                day, so pressing it many times only replaces today&apos;s point.
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-600">
              Open a mutual fund below and choose &quot;Switch to auto NAV tracking&quot; to get live
              prices and a refresh button. Other investments are updated by entering their current
              value.
            </p>
          )}
        </div>
      )}

      <form
        action={addInvestment}
        className="bg-white rounded-2xl shadow p-4 grid grid-cols-1 sm:grid-cols-2 gap-2"
      >
        <input
          name="name"
          placeholder="Name (e.g. UTI Nifty 50 Fund, SBI Gold, PPF, Reliance shares)"
          className="border rounded-lg px-3 py-2"
          required
        />

        <select
          name="asset_type"
          className="border rounded-lg px-3 py-2"
          defaultValue="mutual_fund"
        >
          {ASSET_TYPES.map((a) => (
            <option key={a.value} value={a.value}>
              {a.label}
            </option>
          ))}
        </select>

        <input
          name="already"
          type="number"
          step="0.01"
          min="0"
          placeholder="Already invested earlier (no wallet deduction)"
          className="border rounded-lg px-3 py-2"
        />

        <input
          name="lump"
          type="number"
          step="0.01"
          min="0"
          placeholder="New lump sum now (deducts from wallet)"
          className="border rounded-lg px-3 py-2"
        />

        <input
          name="monthly"
          type="number"
          step="0.01"
          min="0"
          placeholder="Monthly SIP amount (leave empty if none)"
          className="border rounded-lg px-3 py-2"
        />

        <input
          name="day"
          type="number"
          min="1"
          max="31"
          placeholder="SIP day of month (e.g. 7)"
          className="border rounded-lg px-3 py-2"
        />

        <select
          name="wallet_id"
          className="border rounded-lg px-3 py-2 sm:col-span-2"
          defaultValue=""
        >
          <option value="">Wallet (needed for SIP or new lump sum)</option>
          {walletOptions}
        </select>

        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="skip" defaultChecked />
          SIP only: this month&apos;s SIP is already paid (start deducting from next month)
        </label>

        <p className="text-sm font-medium sm:col-span-2 mt-2">
          Track growth (optional, can be done later)
        </p>
        <p className="text-xs text-gray-500 sm:col-span-2 -mt-1">
          Mutual funds: search the fund and enter units for automatic NAV. Stocks, gold, bonds, EPF,
          PPF and others: enter the current value yourself.
        </p>

        <SchemePicker />

        <input
          name="units"
          type="number"
          step="0.0001"
          min="0"
          placeholder="Units you hold now (mutual fund auto mode)"
          className="border rounded-lg px-3 py-2"
        />

        <input
          name="current_value"
          type="number"
          step="0.01"
          min="0"
          placeholder="OR current value now (manual mode)"
          className="border rounded-lg px-3 py-2"
        />

        <button className="bg-black text-white rounded-lg py-2 sm:col-span-2">
          Add investment
        </button>
      </form>

      <div className="space-y-3">
          {rows.map(({ inv: i, invested, value, hasValue, gain, gainPct, realized, entries, lastUpdate }) => {
          const monthly = Number(i.monthly_amount);
          return (
            <div key={i.id} className="bg-white rounded-2xl shadow p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-semibold">
                    {i.name}{' '}
                    <span className="text-xs rounded-full px-2 py-1 bg-purple-100 text-purple-800">
                      {assetLabel(i.asset_type)}
                    </span>{' '}
                    {monthly > 0 && (
                      <span
                        className={`text-xs rounded-full px-2 py-1 ${
                          i.active ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        {i.active ? 'SIP active' : 'SIP paused'}
                      </span>
                    )}{' '}
                    <span className="text-xs rounded-full px-2 py-1 bg-blue-100 text-blue-800">
                      {i.scheme_code ? 'auto NAV' : 'manual value'}
                    </span>
                  </p>

                  <p className="text-sm text-gray-600">
                    {monthly > 0
                      ? `${inr(monthly)} every month on day ${i.sip_day} · ${
                          i.wallets?.name ?? 'no wallet'
                        }`
                      : 'No monthly SIP (add money whenever you invest)'}
                  </p>

                  <p className="text-xs text-gray-500">
                    {monthly > 0 ? `Last SIP month: ${i.last_run_month ?? 'not yet'}` : ''}
                    {i.scheme_code ? ` · ${Number(i.units)} units` : ''}
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-gray-500">Invested {inr(invested)}</p>
                  <p className="text-lg font-semibold">
                    {inr(value)}
                    {!hasValue && <span className="text-xs text-gray-400"> (no value yet)</span>}
                  </p>
                  {hasValue && (
                    <p className={`text-sm ${gain >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {gain >= 0 ? '▲' : '▼'} {inr(Math.abs(gain))} ({pct(gainPct)})
                    </p>
                  )}
                </div>
              </div>
              {i.scheme_code && (
                <PriceStrip id={i.id} update={lastUpdate} code={i.scheme_code} today={today} />
              )}
              <div className="flex gap-2 mt-3">
                {monthly > 0 && (
                  <form action={toggleInvestment}>
                    <input type="hidden" name="id" value={i.id} />
                    <input type="hidden" name="active" value={String(i.active)} />
                    <button className="border rounded-lg px-2 py-1 text-sm">
                      {i.active ? 'Pause SIP' : 'Resume SIP'}
                    </button>
                  </form>
                )}
                <DeleteInvButton id={i.id} />
              </div>

              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-blue-600">
                  Add money (lump sum / top-up)
                </summary>
                <form action={addContribution} className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                  <input type="hidden" name="id" value={i.id} />
                  <input
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="Amount"
                    className="border rounded-lg px-3 py-2"
                    required
                  />
                  <input
                    name="date"
                    type="date"
                    defaultValue={today}
                    className="border rounded-lg px-3 py-2"
                    required
                  />
                  <select
                    name="wallet_id"
                    defaultValue=""
                    className="border rounded-lg px-3 py-2"
                  >
                    <option value="">Wallet</option>
                    {walletOptions}
                  </select>
                  <label className="flex items-center gap-2 text-sm sm:col-span-3">
                    <input type="checkbox" name="deduct" defaultChecked />
                    Deduct from this wallet (untick for employer EPF, gifts, etc.)
                  </label>
                  <button className="bg-black text-white rounded-lg py-2 sm:col-span-3">
                    Add money
                  </button>
                </form>
                <p className="text-xs text-gray-500 mt-1">
                  For manual-value investments, update the current value after adding money.
                </p>
              </details>

              <WithdrawBlock
                id={i.id}
                invested={invested}
                value={value}
                realized={realized}
                today={today}
                wallets={wallets ?? []}
              />

              {!i.scheme_code && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-blue-600">
                    Update current value (manual)
                  </summary>
                  <form action={setCurrentValue} className="flex gap-2 mt-2">
                    <input type="hidden" name="id" value={i.id} />
                    <input
                      name="value"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="What is it worth today?"
                      className="flex-1 border rounded-lg px-3 py-2"
                      required
                    />
                    <button className="bg-black text-white rounded-lg px-4 py-2">Save</button>
                  </form>
                </details>
              )}

              {i.asset_type === 'mutual_fund' && (
                <details className="mt-3">
                  <summary className="cursor-pointer text-sm text-blue-600">
                    {i.scheme_code ? 'Change auto NAV tracking' : 'Switch to auto NAV tracking'}
                  </summary>
                  <form action={setTracking} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                    <input type="hidden" name="id" value={i.id} />
                    <SchemePicker defaultCode={i.scheme_code ?? ''} />
                    <input
                      name="units"
                      type="number"
                      step="0.0001"
                      min="0"
                      defaultValue={Number(i.units) || ''}
                      placeholder="Units you hold now"
                      className="border rounded-lg px-3 py-2"
                      required
                    />
                    <button className="bg-black text-white rounded-lg py-2">Save tracking</button>
                  </form>
                  {i.scheme_code && (
                    <form action={stopTracking} className="mt-2">
                      <input type="hidden" name="id" value={i.id} />
                      <button className="border rounded-lg px-3 py-1 text-sm">
                        Stop auto tracking (go manual)
                      </button>
                    </form>
                  )}
                </details>
              )}
              <HistoryBlock entries={entries} />
              <details className="mt-3">
                <summary className="cursor-pointer text-sm text-blue-600">Edit monthly SIP</summary>
                <form
                  action={updateInvestment}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2 mt-2"
                >
                  <input type="hidden" name="id" value={i.id} />
                  <input
                    name="monthly"
                    type="number"
                    step="0.01"
                    min="0"
                    defaultValue={monthly}
                    placeholder="Monthly amount (0 = none)"
                    className="border rounded-lg px-3 py-2"
                  />
                  <input
                    name="day"
                    type="number"
                    min="1"
                    max="31"
                    defaultValue={i.sip_day}
                    className="border rounded-lg px-3 py-2"
                  />
                  <select
                    name="wallet_id"
                    defaultValue={i.wallet_id ?? ''}
                    className="border rounded-lg px-3 py-2"
                  >
                    <option value="">Wallet</option>
                    {walletOptions}
                  </select>
                  <button className="bg-black text-white rounded-lg py-2">Save</button>
                </form>
              </details>
            </div>
          );
        })}

        {investments.length === 0 && (
          <p className="text-gray-500">No investments yet. Add your first one above.</p>
        )}
      </div>

      {investments.length > 0 && (
        <div className="space-y-4">
          <InvestmentLine series={summary.series} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InvestmentBars funds={summary.funds} />
            <AllocationPie data={summary.byType} />
          </div>
        </div>
      )}
    </div>
  );
}
