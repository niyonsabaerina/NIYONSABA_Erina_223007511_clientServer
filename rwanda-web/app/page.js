"use client";
import { useEffect, useState } from "react";
import { useFetch } from "../lib/api";
import { Empty, ErrorBox, GuideCard, Loading, Pager } from "../components/ui";

const LANGS = ["English", "French", "Kinyarwanda", "Swahili", "German"];

export default function Home() {
  const [qIn, setQIn] = useState(""), [q, setQ] = useState("");
  const [lang, setLang] = useState(""), [price, setPrice] = useState(""), [page, setPage] = useState(1);

  useEffect(() => { const t = setTimeout(() => { setQ(qIn); setPage(1); }, 350); return () => clearTimeout(t); }, [qIn]);

  const params = new URLSearchParams({ page });
  if (q) params.set("q", q);
  if (lang) params.set("language", lang);
  if (price) params.set("max_price", price);
  const { loading, error, data, reload } = useFetch(`/guides/?${params}`);

  return (
    <>
      <h1>Find a local guide</h1>
      <p className="muted">Pick a guide, choose a free day on the calendar, and book.</p>
      <div className="filters">
        <input placeholder="Search by name" value={qIn} onChange={(e) => setQIn(e.target.value)} aria-label="Search guides" />
        <select value={lang} onChange={(e) => { setLang(e.target.value); setPage(1); }} aria-label="Language">
          <option value="">All languages</option>{LANGS.map((l) => <option key={l}>{l}</option>)}
        </select>
        <select value={price} onChange={(e) => { setPrice(e.target.value); setPage(1); }} aria-label="Max price">
          <option value="">Any price</option><option value="50">Up to $50</option><option value="60">Up to $60</option><option value="100">Up to $100</option>
        </select>
        <button className="btn alt" onClick={() => { setQIn(""); setQ(""); setLang(""); setPrice(""); setPage(1); }}>Clear</button>
      </div>
      {loading && <Loading />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && !loading && (data.results.length === 0
        ? <Empty>No guides match. Try a different search or clear the filters.</Empty>
        : <>
            <p className="muted" aria-live="polite">{data.count} guide{data.count === 1 ? "" : "s"} found</p>
            <div className="grid">{data.results.map((g) => <GuideCard key={g.id} g={g} />)}</div>
            <Pager page={page} count={data.count} onPage={setPage} />
          </>)}
    </>
  );
}
