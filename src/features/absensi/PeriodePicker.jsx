import { useId } from "react";
import {
  MONTH_OPTIONS,
  getWibPeriod,
  getYearOptions,
} from "@/features/absensi/constants";

const selectClass =
  "appearance-none rounded-xl border border-slate-700 bg-slate-950 pl-3 pr-9 py-2 text-xs sm:text-sm text-slate-100 [color-scheme:dark] focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed";

function SelectChevron() {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="currentColor"
      className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      aria-hidden
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 10.17l3.71-2.94a.75.75 0 1 1 1.04 1.08l-4.24 3.36a.75.75 0 0 1-.94 0L5.21 8.31a.75.75 0 0 1 .02-1.1Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default function PeriodePicker({
  bulan,
  tahun,
  onChange,
  disabled = false,
}) {
  const baseId = useId();
  const years = getYearOptions(getWibPeriod().tahun);

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      role="group"
      aria-label="Pilih periode absensi"
    >
      <label htmlFor={`${baseId}-bulan`} className="sr-only">
        Bulan
      </label>
      <div className="relative">
        <select
          id={`${baseId}-bulan`}
          value={bulan}
          disabled={disabled}
          onChange={(e) =>
            onChange({ bulan: Number(e.target.value), tahun })
          }
          className={selectClass}
        >
          {MONTH_OPTIONS.map((month) => (
            <option key={month.value} value={month.value}>
              {month.label}
            </option>
          ))}
        </select>
        <SelectChevron />
      </div>

      <label htmlFor={`${baseId}-tahun`} className="sr-only">
        Tahun
      </label>
      <div className="relative">
        <select
          id={`${baseId}-tahun`}
          value={tahun}
          disabled={disabled}
          onChange={(e) =>
            onChange({ bulan, tahun: Number(e.target.value) })
          }
          className={selectClass}
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
            </option>
          ))}
        </select>
        <SelectChevron />
      </div>
    </div>
  );
}
