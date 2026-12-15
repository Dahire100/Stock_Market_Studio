interface VisualizerExplainerFooterProps {
  formula: string;
  assumptions: string;
  limitations: string;
  label?: string;
}

export function VisualizerExplainerFooter({
  formula,
  assumptions,
  limitations,
  label = 'Simulated Educational Model',
}: VisualizerExplainerFooterProps) {
  return (
    <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span>Model Specification &amp; Transparency</span>
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-blue-600 dark:text-blue-400">Formula</div>
          <p className="mt-1 font-mono text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">{formula}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Assumptions</div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{assumptions}</p>
        </div>
        <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
          <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">Limitations</div>
          <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">{limitations}</p>
        </div>
      </div>
    </div>
  );
}
