"use client";
import Link from "next/link";

export const FALLBACK = "https://placehold.co/800x600/e4ebe2/2f4a3a?text=Local+guide";
export const photo = (g) => (!g.photo_url ? FALLBACK : /^https?:/.test(g.photo_url) ? g.photo_url : "https://" + g.photo_url);

export function Loading({ rows = 6 }) {
  return <div className="grid" aria-busy="true">{Array.from({ length: rows }).map((_, i) => <div key={i} className="skeleton" />)}</div>;
}
export function Empty({ children }) { return <div className="empty">{children}</div>; }
export function ErrorBox({ message, onRetry }) {
  return (
    <div className="error" role="alert">
      <p>{message}</p>
      {onRetry && <button className="btn alt" onClick={onRetry}>Try again</button>}
    </div>
  );
}
export function Pager({ page, count, size = 6, onPage }) {
  const pages = Math.max(1, Math.ceil(count / size));
  if (pages <= 1) return null;
  return (
    <div className="pager">
      <button className="btn alt" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="btn alt" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  );
}
export function GuideCard({ g }) {
  return (
    <article className="card">
      <img src={photo(g)} alt={g.name} loading="lazy" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK; }} />
      <div className="in">
        <h3>{g.name}</h3>
        <div className="muted">{g.location || "Rwanda"}</div>
        <div className="tags">{(g.languages || []).map((l) => <span key={l} className="tag">{l}</span>)}</div>
        <div className="foot">
          <strong className="price">${g.daily_rate} <small>/ day</small></strong>
          <Link className="btn" href={`/guides/${g.id}`}>View &amp; book</Link>
        </div>
      </div>
    </article>
  );
}
