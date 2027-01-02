"use client";

import { useState } from "react";

type Result = {
  schemeCode: number;
  schemeName: string;
  navDate?: string | null;
  stale?: boolean;
};

export default function SchemePicker({
  defaultCode = "",
}: {
  defaultCode?: string;
}) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [code, setCode] = useState(defaultCode);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  async function search() {
    setMsg("Searching...");
    setResults([]);
    try {
      const res = await fetch(`/api/mf-search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      const list: Result[] = data.results ?? [];
      setResults(list);
      setMsg(list.length ? "" : data.error ?? "No funds found (type at least 3 letters)");
    } catch {
      setMsg("Search failed. You can still use manual value updates.");
    }
  }

  return (
    <div className="space-y-2 sm:col-span-2">
      <input type="hidden" name="scheme_code" value={code} />

      <div className="flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
          placeholder="Search fund for auto NAV (e.g. UTI Nifty 50 direct growth)"
          className="flex-1 rounded-lg border px-3 py-2"
        />
        <button
          type="button"
          onClick={search}
          className="rounded-lg border px-3 py-2 text-sm"
        >
          Search
        </button>
      </div>

      {msg && <p className="text-xs text-gray-500">{msg}</p>}

      {results.length > 0 && (
        <>
          <select
            size={6}
            className="w-full rounded-lg border px-2 py-1 text-sm"
            onChange={(e) => {
              const r = results.find((x) => String(x.schemeCode) === e.target.value);
              setCode(e.target.value);
              setName(r?.schemeName ?? "");
            }}
          >
            {results.map((r) => (
              <option key={r.schemeCode} value={r.schemeCode} disabled={r.stale}>
                {r.schemeName}
                {r.navDate ? ` (price from ${r.navDate})` : ""}
                {r.stale ? " - no recent price" : ""}
              </option>
            ))}
          </select>
          <p className="text-xs text-gray-500">
            Greyed-out funds have no recent price (closed or merged). Direct Plan - Growth options
            are listed first.
          </p>
        </>
      )}

      {code && (
        <p className="text-xs text-green-700">
          Selected scheme code: <b>{code}</b>
          {name ? ` (${name})` : ""}{" "}
          <button
            type="button"
            className="underline text-gray-600"
            onClick={() => {
              setCode("");
              setName("");
            }}
          >
            clear
          </button>
        </p>
      )}
    </div>
  );
}