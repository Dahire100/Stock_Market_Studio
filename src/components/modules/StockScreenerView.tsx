import { RotateCcw, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useStudio } from '../../context/StudioContext.tsx';
import { formatCompactINR, formatINR, formatSignedPct } from '../../lib/utils.ts';

type SortKey = 'marketCapCr' | 'pe' | 'roce' | 'roe' | 'profitGrowth3Y' | 'dividendYield';

export function StockScreenerView() {
  const { stocks, openStockIn, workspace, toggleWatchlist } = useStudio();
  const [capFilter, setCapFilter] = useState<'All' | 'Large Cap' | 'Mid Cap' | 'Small Cap'>('All');
  const [sectorFilter, setSectorFilter] = useState<string>('All');
  const [nearHighOnly, setNearHighOnly] = useState<boolean>(false);
  const [minDivYield, setMinDivYield] = useState<number>(0);
  const [maxPe, setMaxPe] = useState<number>(125);
  const [minRoce, setMinRoce] = useState<number>(0);
  const [maxDe, setMaxDe] = useState<number>(4);
  const [minGrowth, setMinGrowth] = useState<number>(0);
  const [sortBy, setSortBy] = useState<SortKey>('marketCapCr');

  const sectors = useMemo(
    () => ['All', ...Array.from(new Set(stocks.map((s) => s.sector))).sort()],
    [stocks]
  );

  const applyPreset = (preset: 'compounders' | 'value' | 'growth' | 'dividend' | 'momentum52w' | 'reset') => {
    setNearHighOnly(false);
    setMinDivYield(0);
    setSectorFilter('All');
    if (preset === 'compounders') {
      setCapFilter('All');
      setMaxPe(65);
      setMinRoce(20);
      setMaxDe(0.3);
      setMinGrowth(10);
      setSortBy('roce');
    } else if (preset === 'value') {
      setCapFilter('Large Cap');
      setMaxPe(29);
      setMinRoce(7);
      setMaxDe(1.0);
      setMinGrowth(8);
      setSortBy('pe');
    } else if (preset === 'growth') {
      setCapFilter('All');
      setMaxPe(125);
      setMinRoce(15);
      setMaxDe(1.5);
      setMinGrowth(22);
      setSortBy('profitGrowth3Y');
    } else if (preset === 'dividend') {
      setCapFilter('All');
      setMaxPe(45);
      setMinRoce(10);
      setMaxDe(1.5);
      setMinGrowth(0);
      setMinDivYield(1.5);
      setSortBy('dividendYield');
    } else if (preset === 'momentum52w') {
      setCapFilter('All');
      setMaxPe(125);
      setMinRoce(8);
      setMaxDe(2.5);
      setMinGrowth(5);
      setNearHighOnly(true);
      setSortBy('marketCapCr');
    } else {
      setCapFilter('All');
      setMaxPe(125);
      setMinRoce(0);
      setMaxDe(4);
      setMinGrowth(0);
      setSortBy('marketCapCr');
    }
  };

  const results = useMemo(() => {
    return stocks
      .filter((s) => (capFilter === 'All' ? true : s.capCategory === capFilter))
      .filter((s) => (sectorFilter === 'All' ? true : s.sector === sectorFilter))
      .filter((s) => (nearHighOnly ? s.price >= s.week52High * 0.9 : true))
      .filter((s) => s.dividendYield >= minDivYield)
      .filter((s) => s.pe <= maxPe)
      .filter((s) => s.roce >= minRoce)
      .filter((s) => s.debtToEquity <= maxDe)
      .filter((s) => s.profitGrowth3Y >= minGrowth)
      .sort((a, b) => (sortBy === 'pe' ? a.pe - b.pe : b[sortBy] - a[sortBy]));
  }, [stocks, capFilter, sectorFilter, nearHighOnly, minDivYield, maxPe, minRoce, maxDe, minGrowth, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">Indian Stock Screener</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Filter NSE/BSE equities by valuation, ROCE, leverage, and 3-year earnings growth—inspired by Screener.in.
          </p>
        </div>

        {/* Preset Strategy Screens */}
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => applyPreset('compounders')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 text-xs font-medium"
          >
            Debt-Free Compounders
          </button>
          <button
            onClick={() => applyPreset('value')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 text-xs font-medium"
          >
            Reasonable Valuation
          </button>
          <button
            onClick={() => applyPreset('growth')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 text-xs font-medium"
          >
            High Profit Growth (&gt;22%)
          </button>
          <button
            onClick={() => applyPreset('dividend')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 text-xs font-medium"
          >
            Dividend Yield (&ge;1.5%)
          </button>
          <button
            onClick={() => applyPreset('momentum52w')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] hover:border-blue-500 text-xs font-medium"
          >
            Near 52W High
          </button>
          <button
            onClick={() => applyPreset('reset')}
            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-500 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        </div>
      </div>

      {/* Filter Control Deck */}
      <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
        <div>
          <label className="block font-medium text-slate-600 dark:text-slate-300 mb-1.5">Market Cap Bucket</label>
          <select
            value={capFilter}
            onChange={(e) => setCapFilter(e.target.value as typeof capFilter)}
            className="w-full h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
          >
            <option value="All">All Caps</option>
            <option value="Large Cap">Large Cap</option>
            <option value="Mid Cap">Mid Cap</option>
            <option value="Small Cap">Small Cap</option>
          </select>
          <label className="block font-medium text-slate-600 dark:text-slate-300 mt-2.5 mb-1">Sector</label>
          <select
            value={sectorFilter}
            onChange={(e) => setSectorFilter(e.target.value)}
            className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120]"
          >
            {sectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>
        </div>
        <div>
          <div className="flex justify-between mb-1.5">
            <span>Max P/E Ratio</span>
            <span className="font-mono">{maxPe}×</span>
          </div>
          <input type="range" min={10} max={125} step={5} value={maxPe} onChange={(e) => setMaxPe(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1.5">
            <span>Min ROCE</span>
            <span className="font-mono">{minRoce}%</span>
          </div>
          <input type="range" min={0} max={40} step={2} value={minRoce} onChange={(e) => setMinRoce(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1.5">
            <span>Max Debt / Equity</span>
            <span className="font-mono">{maxDe.toFixed(1)}</span>
          </div>
          <input type="range" min={0} max={4} step={0.1} value={maxDe} onChange={(e) => setMaxDe(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
        <div>
          <div className="flex justify-between mb-1.5">
            <span>Min 3Y Profit CAGR</span>
            <span className="font-mono">{minGrowth}%</span>
          </div>
          <input type="range" min={0} max={45} step={2} value={minGrowth} onChange={(e) => setMinGrowth(Number(e.target.value))} className="w-full accent-blue-600" />
        </div>
      </div>

      {/* Results Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono text-slate-500">
            Showing <strong className="text-slate-900 dark:text-slate-100">{results.length}</strong> matching NSE companies
          </span>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-8 px-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0B1120] text-xs"
            >
              <option value="marketCapCr">Market Cap (High → Low)</option>
              <option value="pe">P/E Ratio (Low → High)</option>
              <option value="roce">ROCE % (High → Low)</option>
              <option value="roe">ROE % (High → Low)</option>
              <option value="profitGrowth3Y">3Y Profit Growth</option>
              <option value="dividendYield">Dividend Yield</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                <th className="py-2.5 px-4">Company</th>
                <th className="py-2.5 px-3 text-right">CMP (₹)</th>
                <th className="py-2.5 px-3 text-right">Market Cap</th>
                <th className="py-2.5 px-3 text-right">P/E</th>
                <th className="py-2.5 px-3 text-right">ROCE</th>
                <th className="py-2.5 px-3 text-right">ROE</th>
                <th className="py-2.5 px-3 text-right">D/E</th>
                <th className="py-2.5 px-3 text-right">3Y PAT Gr.</th>
                <th className="py-2.5 px-3 text-right">Div Yield</th>
                <th className="py-2.5 px-4 text-right">Analyze</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-mono tabular-nums">
              {results.map((s) => {
                const starred = workspace.watchlist.includes(s.symbol);
                return (
                  <tr key={s.symbol} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-sans">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => toggleWatchlist(s.symbol)}
                          className={starred ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600'}
                        >
                          <Star className={`w-3.5 h-3.5 ${starred ? 'fill-current' : ''}`} />
                        </button>
                        <div>
                          <div className="font-mono font-semibold text-slate-900 dark:text-slate-100">{s.symbol}</div>
                          <div className="text-[11px] text-slate-500">{s.shortName} · {s.capCategory}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div>{formatINR(s.price)}</div>
                      <div className={s.changePercent >= 0 ? 'text-[10px] text-emerald-500' : 'text-[10px] text-rose-500'}>
                        {formatSignedPct(s.changePercent)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right">{formatCompactINR(s.marketCapCr)}</td>
                    <td className="py-2.5 px-3 text-right">{s.pe.toFixed(1)}×</td>
                    <td className="py-2.5 px-3 text-right text-emerald-600 dark:text-emerald-400">{s.roce.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-right">{s.roe.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-right">{s.debtToEquity.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right">{s.profitGrowth3Y.toFixed(1)}%</td>
                    <td className="py-2.5 px-3 text-right">{s.dividendYield.toFixed(2)}%</td>
                    <td className="py-2.5 px-4 text-right font-sans whitespace-nowrap">
                      <button
                        onClick={() => openStockIn(s.symbol, 'research')}
                        className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 mr-1.5"
                      >
                        Research
                      </button>
                      <button
                        onClick={() => openStockIn(s.symbol, 'design-lab')}
                        className="px-2.5 py-1 rounded border border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10"
                      >
                        Lab
                      </button>
                    </td>
                  </tr>
                );
              })}
              {results.length === 0 && (
                <tr>
                  <td colSpan={10} className="py-10 text-center font-sans text-slate-500">
                    No stocks match all active filters. Click Reset to widen your screening criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
