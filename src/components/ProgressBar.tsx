export default function ProgressBar({
  ratio,
  barClass,
}: {
  ratio: number;
  barClass: string;
}) {
  const pct = Math.max(0, Math.min(ratio, 1)) * 100;
  return (
    <div
      className="h-2.5 overflow-hidden rounded-full bg-gray-100"
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full ${barClass}`} style={{ width: `${pct}%` }} />
    </div>
  );
}