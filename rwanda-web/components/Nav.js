"use client";
import Link from "next/link";
import { supabase, useUser } from "../lib/api";

export default function Nav() {
  const { user } = useUser();
  return (
    <header>
      <Link href="/" className="brand">Explore<b>Rwanda</b></Link>
      <nav>
        <Link href="/">Guides</Link>
        {user && <Link href="/bookings">My bookings</Link>}
        {user?.role === "guide" && <Link href="/guides/new">Add listing</Link>}
        {user && <Link href="/analytics">Analytics</Link>}
        {user
          ? <button className="btn alt" onClick={async () => { await supabase.auth.signOut(); location.href = "/"; }}>Log out ({user.role})</button>
          : <Link className="btn" href="/login">Log in</Link>}
      </nav>
    </header>
  );
}
