"use client";

import { useState, useSyncExternalStore } from "react";

type Expense = {
  id: string;
  description: string;
  category: string;
  amount: number; // cents
  date: string;
};

const KEY = "expense-tracker-v1";
const CHANGE_EVENT = "expenses-changed";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot() {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function save(expenses: Expense[]) {
  localStorage.setItem(KEY, JSON.stringify(expenses));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function money(cents: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export default function Home() {
  const raw = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  const [error, setError] = useState("");

  let expenses: Expense[] = [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) expenses = parsed;
  } catch {
    // Ignore invalid saved data.
  }

  const total = expenses.reduce((sum, expense) => sum + expense.amount, 0);

  function addExpense(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const description = String(data.get("description") ?? "").trim();
    const amountText = String(data.get("amount") ?? "").trim();
    const amount = Math.round(Number(amountText) * 100);

    if (!description || !/^\d+(\.\d{1,2})?$/.test(amountText) || amount <= 0) {
      setError("Enter a description and a positive amount with up to two decimals.");
      return;
    }

    const expense: Expense = {
      id: crypto.randomUUID(),
      description,
      category: String(data.get("category")),
      amount,
      date: String(data.get("date")),
    };

    try {
      save([expense, ...expenses]);
      form.reset();
      setError("");
    } catch {
      setError("Could not save. Check that browser storage is available.");
    }
  }

  function removeExpense(id: string) {
    try {
      save(expenses.filter((expense) => expense.id !== id));
      setError("");
    } catch {
      setError("Could not save. Check that browser storage is available.");
    }
  }

  const field = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2";

  return (
    <main className="min-h-screen bg-slate-50 p-6 text-slate-900">
      <div className="mx-auto max-w-2xl space-y-6">
        <header>
          <h1 className="text-3xl font-bold">Expense tracker</h1>
          <p className="mt-1 text-slate-600">Keep track of your spending.</p>
        </header>

        <section className="rounded-xl bg-slate-900 p-6 text-white">
          <p className="text-sm text-slate-300">Total expenses</p>
          <p className="mt-1 text-3xl font-bold">{money(total)}</p>
        </section>

        <form onSubmit={addExpense} className="space-y-4 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Add expense</h2>
          <label className="block">
            <span className="mb-1 block text-sm">Description</span>
            <input name="description" required maxLength={100} className={field} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <span className="mb-1 block text-sm">Amount (USD)</span>
              <input name="amount" type="number" min="0.01" step="0.01" required className={field} />
            </label>
            <label>
              <span className="mb-1 block text-sm">Date</span>
              <input name="date" type="date" required className={field} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm">Category</span>
            <select name="category" className={field}>
              <option>Food</option>
              <option>Transport</option>
              <option>Housing</option>
              <option>Shopping</option>
              <option>Health</option>
              <option>Other</option>
            </select>
          </label>
          {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
          <button className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white hover:bg-blue-700">
            Add expense
          </button>
        </form>

        <section className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-xl font-semibold">Expenses</h2>
          {expenses.length === 0 ? (
            <p className="mt-4 text-slate-500">No expenses yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {expenses.map((expense) => (
                <li key={expense.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-medium">{expense.description}</p>
                    <p className="text-sm text-slate-500">{expense.category} · {expense.date}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-semibold">{money(expense.amount)}</span>
                    <button
                      type="button"
                      onClick={() => removeExpense(expense.id)}
                      aria-label={`Delete ${expense.description}`}
                      className="text-sm text-red-700 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
