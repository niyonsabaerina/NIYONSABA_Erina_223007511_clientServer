"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { api, useFetch, useUser } from "../../../lib/api";
import Calendar from "../../../components/Calendar";
import { ErrorBox, Loading, photo, FALLBACK } from "../../../components/ui";

export default function GuideDetail() {
  const { id } = useParams();
  const guide = useFetch(`/guides/${id}/`);
  const booked = useFetch(`/guides/${id}/booked-dates/`);
  const { user } = useUser();
  const [date, setDate] = useState(""), [busy, setBusy] = useState(false);
  const [err, setErr] = useState(""), [ok, setOk] = useState("");

  async function book() {
    setBusy(true); setErr(""); setOk("");
    try {
      await api("/bookings/", { method: "POST", body: { guide_id: Number(id), tour_date: date } });
      setOk(`Booked for ${date}. See it under My bookings.`); setDate("");
    } catch (e) { setErr(e.message); }   // 409 shows the server's clear message here
    setBusy(false);
    booked.reload();                      // greys out the day (or the one someone else just took)
  }

  if (guide.loading) return <Loading rows={1} />;
  if (guide.error) return <ErrorBox message={guide.error} onRetry={guide.reload} />;
  const g = guide.data;

  return (
    <div className="detail">
      <img src={photo(g)} alt={g.name} onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK; }} />
      <div>
        <Link href="/" className="muted">← All guides</Link>
        <h1>{g.name}</h1>
        <div className="muted">{g.location || "Rwanda"}</div>
        <p>{g.bio || "This guide hasn't added a bio yet."}</p>
        <div className="tags">{g.languages.map((l) => <span key={l} className="tag">{l}</span>)}</div>
        <p className="price">${g.daily_rate} <small>/ day</small></p>

        <h2>Pick a date</h2>
        {booked.error && <ErrorBox message={booked.error} onRetry={booked.reload} />}
        {booked.loading && !booked.data ? <Loading rows={1} /> : <Calendar booked={booked.data || []} value={date} onChange={(d) => { setDate(d); setErr(""); setOk(""); }} />}

        {err && <div className="error" role="alert"><p>{err}</p></div>}
        {ok && <div className="success" role="status">{ok}</div>}
        {!user
          ? <Link className="btn" href="/login">Log in to book</Link>
          : user.role !== "tourist"
            ? <p className="muted">Guide accounts can't book. Log in as a tourist.</p>
            : <button className="btn" disabled={!date || busy} onClick={book}>{busy ? "Booking…" : date ? `Book ${date}` : "Choose a date"}</button>}
      </div>
    </div>
  );
}
