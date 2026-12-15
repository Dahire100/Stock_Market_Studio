import { BookMarked, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { CHEATSHEETS, CheatsheetSection } from '../../data/revisionData.ts';
import { cn } from '../../lib/utils.ts';

const ALL_CATEGORIES: Array<'All' | CheatsheetSection['category']> = [
  'All',
  'Stock Market Basics',
  'Fundamental Ratios',
  'Candlestick Patterns',
  'Technical Indicators',
  'Options Greeks',
  'Trading Strategies',
  'Risk Management',
];

export function CheatsheetsView() {
  const [selectedCategory, setSelectedCategory] = useState<'All' | CheatsheetSection['category']>('All');
  const [query, setQuery] = useState('');

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATSHEETS.filter((sec) => selectedCategory === 'All' || sec.category === selectedCategory)
      .map((sec) => {
        if (!q) return sec;
        const matchedItems = sec.items.filter(
          (item) =>
            item.term.toLowerCase().includes(q) ||
            item.formulaOrRule.toLowerCase().includes(q) ||
            item.interpretation.toLowerCase().includes(q)
        );
        if (
          sec.title.toLowerCase().includes(q) ||
          sec.category.toLowerCase().includes(q) ||
          matchedItems.length > 0
        ) {
          return { ...sec, items: matchedItems.length > 0 ? matchedItems : sec.items };
        }
        return null;
      })
      .filter((s): s is CheatsheetSection => s !== null);
  }, [selectedCategory, query]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Stock Market Cheatsheets
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            High-density reference cards covering NSE timings, valuation ratios, candlestick triggers, indicator formulas, Black-Scholes Greeks, and position sizing.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter formulas or terms..."
            className="w-full h-9 pl-9 pr-3 text-xs sm:text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        {ALL_CATEGORIES.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={cn(
              'px-3 py-1.5 rounded-md text-xs font-medium transition-colors',
              selectedCategory === category
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            )}
          >
            {category}
          </button>
        ))}
      </div>

      {filteredSections.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-sm text-slate-500 dark:text-slate-400">
          No cheatsheet entries matched “{query}”. Try clearing the search filter.
        </div>
      ) : (
        <div className="space-y-6">
          {filteredSections.map((section) => (
            <section
              key={section.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden"
            >
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400 font-medium">
                    <BookMarked className="w-3.5 h-3.5" />
                    <span>{section.category}</span>
                  </div>
                  <h2 className="mt-0.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {section.title}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md sm:text-right">
                  {section.summary}
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50/60 dark:bg-[#0B1120]/50">
                      <th className="py-2.5 px-5 w-1/4">Concept / Term</th>
                      <th className="py-2.5 px-5 w-1/3">Formula / Rule</th>
                      <th className="py-2.5 px-5">Practical Interpretation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                    {section.items.map((item) => (
                      <tr
                        key={item.term}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                      >
                        <td className="py-3.5 px-5 font-medium text-slate-900 dark:text-slate-100 align-top">
                          {item.term}
                        </td>
                        <td className="py-3.5 px-5 font-mono text-xs text-blue-700 dark:text-blue-300 align-top leading-relaxed">
                          {item.formulaOrRule}
                        </td>
                        <td className="py-3.5 px-5 text-slate-600 dark:text-slate-300 align-top leading-relaxed">
                          {item.interpretation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
