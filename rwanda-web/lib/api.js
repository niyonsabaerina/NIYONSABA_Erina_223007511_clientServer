"use client";
import { createClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useState } from "react";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "http://missing",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "missing"
);
const BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api";
const FRIENDLY = { 401: "Please log in again.", 403: "Your account can't do this.", 404: "We couldn't find that.", 409: "That date is already taken." };

function message(d) {
  if (!d) return "";
  if (d.detail) return d.detail;
  const k = Object.keys(d)[0];
  return k ? `${k}: ${[].concat(d[k]).join(" ")}` : "";
}

// The only place the Supabase token is attached to a Django request.
export async function api(path, { method = "GET", body } = {}) {
  const { data: { session } } = await supabase.auth.getSession();
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", ...(session && { Authorization: `Bearer ${session.access_token}` }) },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw Object.assign(new Error("Can't reach the server. Check your connection and try again."), { status: 0 });
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw Object.assign(new Error(message(data) || FRIENDLY[res.status] || "Something went wrong."), { status: res.status });
  return data;
}

// loading / error / data in one hook
export function useFetch(path) {
  const [s, set] = useState({ loading: true, error: null, data: null });
  const load = useCallback(async () => {
    if (!path) return;
    set((x) => ({ ...x, loading: true, error: null }));
    try { set({ loading: false, error: null, data: await api(path) }); }
    catch (e) { set({ loading: false, error: e.message, data: null }); }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...s, reload: load };
}

// Who is logged in, and their role, as decided by Django (/api/me/)
export function useUser() {
  const [u, setU] = useState({ loading: true, user: null });
  useEffect(() => {
    let alive = true;
    async function refresh(session) {
      if (!session) return alive && setU({ loading: false, user: null });
      try { const me = await api("/me/"); alive && setU({ loading: false, user: me }); }
      catch { alive && setU({ loading: false, user: null }); }
    }
    supabase.auth.getSession().then(({ data }) => refresh(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setTimeout(() => refresh(s), 0); });
    return () => { alive = false; sub.subscription.unsubscribe(); };
  }, []);
  return u;
}
