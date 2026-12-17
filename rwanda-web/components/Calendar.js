"use client";
import { useState } from "react";

const iso = (y, m, d) => `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

export default function Calendar({ booked = [], value, onChange }) {
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const today = iso(now.getFullYear(), now.getMonth(), now.getDate());
  const first = new Date(ym.y, ym.m, 1).getDay();
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const move = (n) => setYm(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; });
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];

  return (
    <div className="cal">
      <div className="calhead">
        <button className="btn alt" onClick={() => move(-1)} aria-label="Previous month">‹</button>
        <strong>{new Date(ym.y, ym.m, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" })}</strong>
        <button className="btn alt" onClick={() => move(1)} aria-label="Next month">›</button>
      </div>
      <div className="calgrid">
        {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <span key={i} className="dow">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = iso(ym.y, ym.m, d);
          const taken = booked.includes(k), past = k < today;
          return (
            <button key={i} disabled={taken || past} onClick={() => onChange(k)}
              className={"day" + (taken ? " taken" : "") + (value === k ? " sel" : "")}
              title={taken ? "Already booked" : ""}>{d}</button>
          );
        })}
      </div>
      <p className="muted small"><span className="dot taken" /> booked &nbsp; <span className="dot sel" /> your choice</p>
    </div>
  );
}
