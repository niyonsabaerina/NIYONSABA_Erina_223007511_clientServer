"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabase } from "../../lib/api";

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState(""), [password, setPassword] = useState(""), [role, setRole] = useState("tourist");
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");

  async function submit(e) {
    e.preventDefault(); setBusy(true); setMsg("");
    const res = mode === "signup"
      ? await supabase.auth.signUp({ email, password, options: { data: { role } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (res.error) return setMsg(res.error.message);
    if (mode === "signup" && !res.data.session) return setMsg("Check your email to confirm your account, then log in.");
    router.push("/");
  }

  return (
    <form className="form" onSubmit={submit}>
      <h1>{mode === "signup" ? "Create your account" : "Welcome back"}</h1>
      <label>Email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></label>
      <label>Password<input required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></label>
      {mode === "signup" && (
        <label>I am a<select value={role} onChange={(e) => setRole(e.target.value)}><option value="tourist">Tourist</option><option value="guide">Guide</option></select></label>
      )}
      {msg && <div className="error" role="alert"><p>{msg}</p></div>}
      <button className="btn" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Sign up" : "Log in"}</button>
      <p className="muted">{mode === "signup" ? "Already registered?" : "New here?"}{" "}
        <button type="button" className="link" onClick={() => { setMode(mode === "signup" ? "login" : "signup"); setMsg(""); }}>{mode === "signup" ? "Log in" : "Sign up"}</button></p>
    </form>
  );
}
