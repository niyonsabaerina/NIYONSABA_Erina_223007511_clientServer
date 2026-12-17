"use client";
import Link from "next/link";
import { useState } from "react";
import { api, useFetch, useUser } from "../../lib/api";
import { Empty, ErrorBox, Loading, Pager } from "../../components/ui";

export default function Bookings() {
  const { user, loading: ul } = useUser();
  const [page, setPage] = useState(1), [err, setErr] = useState("");
  const { loading, error, data, reload } = useFetch(user ? `/bookings/?page=${page}` : null);

  async function cancel(id) {
    setErr("");
    try { await api(`/bookings/${id}/`, { method: "DELETE" }); reload(); }
    catch (e) { setErr(e.message); }
  }

  if (ul) return <Loading rows={1} />;
  if (!user) return <p>Please <Link href="/login">log in</Link> to see your bookings.</p>;
  return (
    <>
      <h1>{user.role === "guide" ? "Bookings with you" : "My bookings"}</h1>
      {err && <ErrorBox message={err} />}
      {loading && <Loading rows={2} />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && !loading && (data.results.length === 0
        ? <Empty>No bookings yet. <Link href="/">Find a guide</Link>.</Empty>
        : <>
            <div className="list">
              {data.results.map((b) => (
                <div key={b.id} className="item">
                  <div><strong>{b.guide_name}</strong><div className="muted">{b.tour_date}</div></div>
                  {user.role === "tourist" && <button className="btn alt" onClick={() => cancel(b.id)}>Cancel</button>}
                </div>
              ))}
            </div>
            <Pager page={page} count={data.count} onPage={setPage} />
          </>)}
    </>
  );
}
