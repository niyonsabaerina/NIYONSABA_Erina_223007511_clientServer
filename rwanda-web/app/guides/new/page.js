"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, supabase, useUser } from "../../../lib/api";
import { ErrorBox, Loading } from "../../../components/ui";

export default function NewGuide() {
  const { user, loading } = useUser();
  const router = useRouter();
  const [f, setF] = useState({ name: "", languages: "", daily_rate: "", location: "", bio: "" });
  const [file, setFile] = useState(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      let photo_url = "";
      if (file) {
        const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "_")}`;
        const up = await supabase.storage.from("guide-photos").upload(path, file);
        if (up.error) throw new Error("Photo upload failed: " + up.error.message);
        photo_url = supabase.storage.from("guide-photos").getPublicUrl(path).data.publicUrl;
      }
      const g = await api("/guides/", { method: "POST", body: {
        name: f.name, location: f.location, bio: f.bio, photo_url,
        languages: f.languages.split(",").map((s) => s.trim()).filter(Boolean),
        daily_rate: f.daily_rate,
      } });
      router.push(`/guides/${g.id}`);
    } catch (e) { setErr(e.message); setBusy(false); }
  }

  if (loading) return <Loading rows={1} />;
  if (!user) return <p>Please <Link href="/login">log in</Link> first.</p>;
  if (user.role !== "guide") return <ErrorBox message="Only guide accounts can add a listing. Sign up again with the Guide account type." />;

  return (
    <form className="form" onSubmit={submit}>
      <h1>Add your listing</h1>
      <label>Name<input required value={f.name} onChange={set("name")} /></label>
      <label>Languages (comma separated)<input required placeholder="English, French" value={f.languages} onChange={set("languages")} /></label>
      <label>Daily rate (USD)<input required type="number" min="1" step="0.01" value={f.daily_rate} onChange={set("daily_rate")} /></label>
      <label>Location<input value={f.location} onChange={set("location")} /></label>
      <label>Bio<textarea rows="3" value={f.bio} onChange={set("bio")} /></label>
      <label>Photo<input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
      {err && <div className="error" role="alert"><p>{err}</p></div>}
      <button className="btn" disabled={busy}>{busy ? "Saving…" : "Create listing"}</button>
    </form>
  );
}
