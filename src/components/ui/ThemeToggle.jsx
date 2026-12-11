import { useTheme } from "@/contexts/ThemeContext";

function SunIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path strokeLinecap="round" d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6l1.4 1.4m10 10l1.4 1.4m0-12.8l-1.4 1.4m-10 10l-1.4 1.4" />
    </svg>
  );
}

function MoonIcon({ className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M20.7 14.2a8.5 8.5 0 0 1-10.9-10.9 8.5 8.5 0 1 0 10.9 10.9Z" />
    </svg>
  );
}

/** Sakelar tema gelap/terang. `compact` = hanya ikon (rail sidebar & topbar mobile). */
export default function ThemeToggle({ className = "", compact = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      onClick={toggleTheme}
      title={isDark ? "Aktifkan tema terang" : "Aktifkan tema gelap"}
      className={`${className} ${compact ? "justify-center" : ""}`}
    >
      {isDark ? (
        <MoonIcon className="h-5 w-5 shrink-0" />
      ) : (
        <SunIcon className="h-5 w-5 shrink-0" />
      )}
      <span className={compact ? "sr-only" : "truncate"}>Mode gelap</span>
      {!compact && (
        <span
          aria-hidden
          className={`ml-auto flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 ring-1 ring-inset ring-ink/15 transition-colors ${
            isDark ? "bg-blue-500" : "bg-line"
          }`}
        >
          <span
            className={`h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
              isDark ? "translate-x-4" : "translate-x-0"
            }`}
          />
        </span>
      )}
    </button>
  );
}
