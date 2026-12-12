import { APPROVAL_OPTIONS } from "@/features/praktikum/constants";

// Tab filter status persetujuan. Dipakai admin (3 status) dan menu Pelaporan Saya (+ Semua).
export default function ApprovalTabs({
  value,
  onChange,
  options = APPROVAL_OPTIONS,
  label = "Filter status persetujuan",
}) {
  return (
    <div
      className="inline-flex flex-wrap rounded-xl border border-hairline/10 bg-slate-900/60 p-1"
      role="group"
      aria-label={label}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
            value === opt.value
              ? "bg-blue-600 text-white"
              : "bg-transparent text-slate-300 hover:bg-slate-800"
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
