export default function MetricCard({ label, value, caption, accent = 'teal', icon }) {
  const styles = {
    teal: {
      bar: 'from-[#132c39] to-[#234d63]',
      badge: 'bg-[#e3f6ef] text-[#006e60] ring-[#bce5d8]',
    },
    sea: {
      bar: 'from-[#006e60] to-[#52d8b3]',
      badge: 'bg-[#eef3f5] text-[#132c39] ring-[#d9e2e6]',
    },
    amber: {
      bar: 'from-[#1f4e5f] to-[#52d8b3]',
      badge: 'bg-[#e8f5f1] text-[#006e60] ring-[#bce5d8]',
    },
    sky: {
      bar: 'from-[#0f766e] to-[#52d8b3]',
      badge: 'bg-[#f1faf8] text-[#132c39] ring-[#cce8e0]',
    },
  };
  const theme = styles[accent] || styles.teal;

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/90 bg-white px-3.5 py-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] sm:px-5 sm:py-4">
      <div className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r ${theme.bar}`} />
      <dt className="flex items-start justify-between gap-2 text-[10px] font-semibold uppercase leading-tight tracking-[0.06em] text-slate-500 sm:gap-3 sm:text-[11px] sm:tracking-[0.08em]">
        <span className="pt-0.5">{label}</span>
        <span
          aria-hidden="true"
          className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ring-1 transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9 sm:rounded-xl [&>svg]:h-3.5 [&>svg]:w-3.5 sm:[&>svg]:h-4 sm:[&>svg]:w-4 ${theme.badge}`}
        >
          {icon}
        </span>
      </dt>
      <dd className="mt-1.5 break-words text-xl font-bold leading-none tracking-tight text-slate-900 tabular-nums sm:mt-2 sm:text-[28px]">
        {value}
      </dd>
      <p className="mt-1.5 text-[11px] font-medium leading-snug text-slate-500 sm:mt-2 sm:text-xs">{caption}</p>
    </div>
  );
}
