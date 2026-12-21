export default function MetricCard({ label, value, caption, accent = 'teal', icon }) {
  const styles = {
    teal: 'bg-[#e3f6ef] text-[#006e60] ring-[#bce5d8]',
    sea: 'bg-[#eaf0f2] text-[#315260] ring-[#d9e2e6]',
    amber: 'bg-[#fff4d9] text-[#986300] ring-[#f4dfab]',
    sky: 'bg-[#e8f4f8] text-[#16708d] ring-[#cce5ed]',
  };

  return (
    <div className="relative min-w-0 rounded-xl border border-[#d9e2e6] bg-white px-4 py-3.5 shadow-sm shadow-slate-200/30">
      <dt className="flex items-start justify-between gap-2 text-[10px] font-semibold uppercase leading-snug tracking-[0.06em] text-[#526974] sm:items-center sm:text-[11px] sm:tracking-[0.08em]">
        <span>{label}</span>
        <span aria-hidden="true" className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ring-1 sm:h-8 sm:w-8 [&>svg]:h-3.5 [&>svg]:w-3.5 sm:[&>svg]:h-4 sm:[&>svg]:w-4 ${styles[accent]}`}>
          {icon}
        </span>
      </dt>
      <dd className="mt-1 break-words text-xl font-bold leading-tight tracking-tight text-[#132c39] tabular-nums sm:text-2xl">
        {value}
      </dd>
      <p className="mt-1 text-xs font-medium text-[#526974]">{caption}</p>
    </div>
  );
}
