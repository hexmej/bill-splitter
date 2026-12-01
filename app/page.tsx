"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/useUser";

type Person = { id: number; name: string };

const TIP_PRESETS = [0, 15, 18, 20, 25];

const fmt = (cents: number) =>
  (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });

function toNumber(value: string) {
  const n = parseFloat(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

// Split a total (in cents) into n parts that add up exactly.
function splitCents(total: number, n: number) {
  const base = Math.floor(total / n);
  const remainder = total - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < remainder ? 1 : 0));
}


export default function Home() {
  const user = useUser();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  // Snapshot of the inputs at the last successful save.
  const [savedKey, setSavedKey] = useState<string | null>(null);
  const [bill, setBill] = useState("");
  const [taxPercent, setTaxPercent] = useState("");
  const [tipPercent, setTipPercent] = useState(18);
  const [customTip, setCustomTip] = useState("");
  const [people, setPeople] = useState<Person[]>([
    { id: 1, name: "" },
    { id: 2, name: "" },
  ]);
  const [nextId, setNextId] = useState(3);

  const tipRate = customTip !== "" ? toNumber(customTip) : tipPercent;

  const billCents = Math.round(toNumber(bill) * 100);
  const taxCents = Math.round((billCents * toNumber(taxPercent)) / 100);
  const tipCents = Math.round((billCents * tipRate) / 100);
  const totalCents = billCents + taxCents + tipCents;
  const shares = people.length > 0 ? splitCents(totalCents, people.length) : [];

  const canSave = billCents > 0 && people.length > 0;
  const currentKey = JSON.stringify([billCents, taxCents, tipCents, people]);
  const isSaved = savedKey === currentKey;

  const save = async () => {
    setSaving(true);
    setSaveError("");
    const { error } = await createClient()
      .from("splits")
      .insert({
        bill_cents: billCents,
        tax_percent: toNumber(taxPercent),
        tip_percent: tipRate,
        tax_cents: taxCents,
        tip_cents: tipCents,
        total_cents: totalCents,
        people: people.map((person, i) => ({
          name: person.name.trim() || `Person ${i + 1}`,
          amount_cents: shares[i],
        })),
      });
    setSaving(false);
    if (error) {
      setSaveError(error.message);
    } else {
      setSavedKey(currentKey);
    }
  };

  const addPerson = () => {
    setPeople([...people, { id: nextId, name: "" }]);
    setNextId(nextId + 1);
  };

  const removePerson = (id: number) =>
    setPeople(people.filter((p) => p.id !== id));

  const renamePerson = (id: number, name: string) =>
    setPeople(people.map((p) => (p.id === id ? { ...p, name } : p)));

  const reset = () => {
    setSaveError("");
    setBill("");
    setTaxPercent("");
    setTipPercent(18);
    setCustomTip("");
    setPeople([
      { id: 1, name: "" },
      { id: 2, name: "" },
    ]);
    setNextId(3);
  };

  return (
    <main>
      <header>
        <div>
          <h1>Bill Splitter</h1>
          <p>Enter the bill, pick a tip, and see what everyone owes.</p>
        </div>
      </header>

      <section className="card">
        <h2>Bill</h2>
        <div className="row">
          <label>
            Bill amount
            <div className="money">
              <span>$</span>
              <input
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={bill}
                onChange={(e) => setBill(e.target.value)}
              />
            </div>
          </label>
          <label>
            Tax (%)
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              placeholder="0"
              value={taxPercent}
              onChange={(e) => setTaxPercent(e.target.value)}
            />
          </label>
        </div>

        <div className="field">
          <span>Tip</span>
          <div className="chips" role="group" aria-label="Tip percentage">
            {TIP_PRESETS.map((p) => (
              <button
                key={p}
                type="button"
                className={customTip === "" && tipPercent === p ? "active" : ""}
                onClick={() => {
                  setTipPercent(p);
                  setCustomTip("");
                }}
              >
                {p}%
              </button>
            ))}
          </div>
        </div>
        <label>
          Custom tip (%)
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="0.5"
            placeholder="Optional"
            value={customTip}
            onChange={(e) => setCustomTip(e.target.value)}
          />
        </label>
      </section>

      <section className="card">
        <h2>People ({people.length})</h2>
        {people.length === 0 && (
          <p className="empty">Add at least one person to split the bill.</p>
        )}
        {people.map((person, i) => (
          <div className="person" key={person.id}>
            <input
              type="text"
              placeholder={`Person ${i + 1}`}
              value={person.name}
              onChange={(e) => renamePerson(person.id, e.target.value)}
              aria-label={`Name of person ${i + 1}`}
            />
            <button
              type="button"
              className="icon"
              onClick={() => removePerson(person.id)}
              aria-label={`Remove person ${i + 1}`}
            >
              ✕
            </button>
          </div>
        ))}
        <button type="button" className="primary" onClick={addPerson}>
          + Add person
        </button>
      </section>

      <section className="card">
        <h2>Summary</h2>
        <div className="summary">
          <div>
            <span>Bill</span>
            <span>{fmt(billCents)}</span>
          </div>
          <div>
            <span>Tax ({toNumber(taxPercent)}%)</span>
            <span>{fmt(taxCents)}</span>
          </div>
          <div>
            <span>Tip ({tipRate}%)</span>
            <span>{fmt(tipCents)}</span>
          </div>
          <div className="total">
            <span>Total</span>
            <span>{fmt(totalCents)}</span>
          </div>
        </div>

        {people.length > 0 && (
          <>
            <ul className="shares">
              {people.map((person, i) => (
                <li key={person.id}>
                  <span>{person.name.trim() || `Person ${i + 1}`}</span>
                  <strong>{fmt(shares[i])}</strong>
                </li>
              ))}
            </ul>
            {new Set(shares).size > 1 && (
              <p className="note">
                Shares differ by a cent so the total adds up exactly.
              </p>
            )}
          </>
        )}

        <div className="actions">
          {user ? (
            <button
              type="button"
              className="active"
              onClick={save}
              disabled={!canSave || saving || isSaved}
            >
              {saving ? "Saving…" : isSaved ? "Saved ✓" : "Save to history"}
            </button>
          ) : user === null ? (
            <Link href="/login?next=/" className="button-link">
              Log in to save
            </Link>
          ) : null}
          <button type="button" onClick={reset}>
            Start over
          </button>
        </div>
        {isSaved && (
          <p className="note">
            Saved. <Link href="/history">View history →</Link>
          </p>
        )}
        {saveError && (
          <p className="error" role="alert">
            Couldn’t save: {saveError}
          </p>
        )}
      </section>
    </main>
  );
}
