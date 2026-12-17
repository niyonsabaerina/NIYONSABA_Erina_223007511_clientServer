"use client";
import Link from "next/link";
import { useFetch, useUser } from "../../lib/api";
import { Empty, ErrorBox, Loading } from "../../components/ui";

export default function Analytics() {
  const { user, loading: ul } = useUser();
  const { loading, error, data, reload } = useFetch(user ? "/analytics/bookings-per-guide/" : null);
  if (ul) return <Loading rows={1} />;
  if (!user) return <p>Please <Link href="/login">log in</Link> to see analytics.</p>;
  const max = Math.max(1, ...(data || []).map((r) => r.total));
  return (
    <>
      <h1>Bookings per guide</h1>
      {loading && <Loading rows={2} />}
      {error && <ErrorBox message={error} onRetry={reload} />}
      {data && (data.length === 0 ? <Empty>No guides yet.</Empty> : (
        <div className="list">
          {data.map((r) => (
            <div key={r.id} className="bar"><span>{r.name}</span>
              <div className="track"><div className="fill" style={{ width: `${(r.total / max) * 100}%` }} /></div><b>{r.total}</b></div>
          ))}
        </div>
      ))}
    </>
  );
}
