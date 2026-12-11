"use client";
// Small building blocks shared by the admin analytics tabs.

export function Card({ title, sub, action, children, className = "" }) {
  return (
    <section className={`mk-card min-w-0 p-4 sm:p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-semibold">{title}</h2>
            {sub && <p className="mt-0.5 text-sm text-[--ink-3]">{sub}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div role="group" aria-label={label} className="mk-no-scrollbar flex max-w-full overflow-x-auto rounded-xl bg-[--surface-2] p-1">
      {options.map((o) => (
        <button key={o.key} type="button" aria-pressed={value === o.key} onClick={() => onChange(o.key)}
          className={`h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-sm font-medium ${value === o.key ? "bg-[--surface] text-[--ink] shadow-sm" : "text-[--ink-2]"}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
