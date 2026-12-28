import RefreshButton from "./RefreshButton";

type Update = {
  nav: number | null;
  navDate: string | null;
  updatedAt: string | null;
} | null;

function ago(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.floor(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

const day = (d: string | null) =>
  d
    ? new Date(d + "T00:00:00Z").toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      })
    : "";

export default function PriceStrip({ id, update }: { id: string; update: Update }) {
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-gray-50 px-3 py-2">
      <p className="text-sm text-gray-600">
        {update?.nav ? (
          <>
            NAV <span className="font-medium text-gray-800">₹{update.nav.toFixed(4)}</span> as of{" "}
            {day(update.navDate)}
          </>
        ) : (
          "No price fetched yet"
        )}
        {update?.updatedAt && (
          <span className="text-gray-500">, updated {ago(update.updatedAt)}</span>
        )}
      </p>
      <RefreshButton id={id} compact />
    </div>
  );
}