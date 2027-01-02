import RefreshButton from "./RefreshButton";

type Update = {
  nav: number | null;
  navDate: string | null;
  updatedAt: string | null;
} | null;

const DAY = 86400000;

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

export default function PriceStrip({
  id,
  update,
  code,
  today,
}: {
  id: string;
  update: Update;
  code: string | null;
  today: string;
}) {
  const age = update?.navDate
    ? Math.round((Date.parse(today) - Date.parse(update.navDate)) / DAY)
    : 0;
  const stale = age > 5;
  const checkHref = code ? `/api/nav-check?code=${code}` : null;

  return (
    <div className="mt-3 space-y-2 rounded-lg bg-gray-50 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-gray-600">
          {update?.nav ? (
            <>
              NAV <span className="font-medium text-gray-800">₹{update.nav.toFixed(4)}</span> as
              of {day(update.navDate)}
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

      {stale && (
        <p className="rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm">
          This price is {age} days old, so the value will not move. The fund may be closed or
          merged. Use &quot;Change auto NAV tracking&quot; below to pick the current Direct Plan -
          Growth.
          {checkHref && (
            <>
              {" "}
              <a href={checkHref} target="_blank" rel="noreferrer" className="text-blue-600 underline">
                Check the price source
              </a>
            </>
          )}
        </p>
      )}

      {!stale && checkHref && (
        <p className="text-xs text-gray-500">
          Scheme {code}.{" "}
          <a href={checkHref} target="_blank" rel="noreferrer" className="text-blue-600 underline">
            Check the price source
          </a>
        </p>
      )}
    </div>
  );
}