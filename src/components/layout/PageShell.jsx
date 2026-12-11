export default function PageShell({ children, className = "" }) {
  return (
    <div
      className={`flex flex-col gap-3 px-3 pb-6 pt-3 sm:px-5 md:h-dvh md:min-h-0 md:overflow-hidden md:pb-3 ${className}`}
    >
      {children}
    </div>
  );
}
