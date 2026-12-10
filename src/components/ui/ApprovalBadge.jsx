import { APPROVAL_LABELS } from "@/features/praktikum/constants";

const TONE = {
  pending: "bg-amber-500/15 text-amber-300 ring-amber-500/30",
  approved: "bg-emerald-500/15 text-emerald-300 ring-emerald-500/30",
  rejected: "bg-rose-500/15 text-rose-300 ring-rose-500/30",
};

export default function ApprovalBadge({ value }) {
  if (!TONE[value]) {
    return <span className="text-slate-400">-</span>;
  }
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${TONE[value]}`}
    >
      {APPROVAL_LABELS[value]}
    </span>
  );
}
