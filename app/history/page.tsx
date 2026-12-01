"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";

type Split = {
  id: string;
  created_at: string;
  bill_cents: number;
  tax_percent: number;
  tip_percent: number;
  tax_cents: number;
  tip_cents: number;
  total_cents: number;
  people: { name: string; amount_cents: number }[];
};

const fmt = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });

export default function HistoryPage() {
  const [splits, setSplits] = useState<Split[] | null>(null);
  const [error, setError] = useState(
    isSupabaseConfigured ? "" : "Supabase isn't set up yet. Add your keys to .env.local and restart the app.",
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    createClient()
      .from("splits")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data, error }) => {
        if (error) setError(error.message);
        else setSplits((data ?? []) as Split[]);
      });
  }, []);

  const remove = async (id: string) => {
    if (!confirm("Delete this split from your history?")) return;
    const { error } = await createClient().from("splits").delete().eq("id", id);
    if (error) setError(error.message);
    else setSplits((current) => current?.filter((s) => s.id !== id) ?? null);
  };

  return (
    <main>
      <header>
        <div>
          <h1>History</h1>
          <p>Every split you’ve saved, newest first.</p>
        </div>
      </header>

      {error && (
        <p className="error" role="alert">
          Couldn’t load your history: {error}
        </p>
      )}

      {!error && splits === null && <p className="empty">Loading…</p>}

      {splits?.length === 0 && (
        <section className="card">
          <p className="empty">
            Nothing saved yet. <Link href="/">Split a bill</Link> and press
            “Save to history”.
          </p>
        </section>
      )}

      {splits?.map((split) => (
        <section className="card" key={split.id}>
          <div className="history-head">
            <div>
              <strong className="history-total">{fmt(split.total_cents)}</strong>
              <span className="note">
                {" "}· {split.people.length}{" "}
                {split.people.length === 1 ? "person" : "people"}
              </span>
            </div>
            <span className="note">{when(split.created_at)}</span>
          </div>
          <p className="note">
            Bill {fmt(split.bill_cents)} + tax {fmt(split.tax_cents)} (
            {Number(split.tax_percent)}%) + tip {fmt(split.tip_cents)} (
            {Number(split.tip_percent)}%)
          </p>
          <ul className="shares">
            {split.people.map((person, i) => (
              <li key={i}>
                <span>{person.name}</span>
                <strong>{fmt(person.amount_cents)}</strong>
              </li>
            ))}
          </ul>
          <div className="actions">
            <button type="button" className="danger" onClick={() => remove(split.id)}>
              Delete
            </button>
          </div>
        </section>
      ))}
    </main>
  );
}
