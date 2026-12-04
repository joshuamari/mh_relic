"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  DROPS_A,
  DROPS_B,
  INPUT_MAX,
  ITEM_BY_ID,
  ITEMS_BY_TIER,
  emptyInventory,
  type Inventory,
  type Item,
  type ItemId,
  type Tier,
} from "@/data/recipes";
import { solve, type Preference, type SolveResult } from "@/lib/solver";

const TIER_STYLES: Record<Exclude<Tier, "mythic">, string> = {
  base: "text-sky-200",
  common: "text-sky-400",
  rare: "text-fuchsia-400",
  legendary: "text-amber-300",
};

const TIER_SECTIONS: { key: Exclude<Tier, "mythic">; title: string }[] = [
  { key: "base", title: "Base materials" },
  { key: "common", title: "Items already owned — Common" },
  { key: "rare", title: "Items already owned — Rare" },
  { key: "legendary", title: "Items already owned — Legendary" },
];

function parseAmount(value: string): number {
  if (value.trim() === "") return 0;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(INPUT_MAX, Math.floor(parsed));
}

function inventoryFromFields(fields: Record<ItemId, string>): Inventory {
  const owned = emptyInventory();
  for (const item of Object.keys(owned) as ItemId[]) {
    owned[item] = parseAmount(fields[item] ?? "");
  }
  return owned;
}

function emptyFields(): Record<ItemId, string> {
  return Object.fromEntries(
    Object.keys(emptyInventory()).map((id) => [id, ""]),
  ) as Record<ItemId, string>;
}

function ItemField({
  item,
  value,
  onChange,
}: {
  item: Item;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={`text-sm font-medium ${TIER_STYLES[item.tier as Exclude<Tier, "mythic">]}`}>
        {item.name}
      </span>
      <input
        type="number"
        min={0}
        max={INPUT_MAX}
        inputMode="numeric"
        placeholder="0"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-10 rounded-md border border-amber-900/50 bg-[#1a140f] px-3 text-amber-50 outline-none ring-amber-400/40 placeholder:text-amber-200/30 focus:border-amber-400 focus:ring-2"
      />
    </label>
  );
}

function ResultPanel({ result }: { result: SolveResult }) {
  if (result.totalChests <= 0) {
    return (
      <section className="mt-8">
        <h2 className="text-2xl font-semibold text-amber-100">No Chest possible</h2>
        <p className="mt-2 text-amber-200/70">
          With these resources you can&apos;t complete even one Chest.
        </p>
      </section>
    );
  }

  const leftoverItems = Object.entries(result.leftover)
    .filter(([, count]) => count > 0)
    .map(([id, count]) => ({ item: ITEM_BY_ID[id as ItemId], count }));

  return (
    <section className="mt-8 space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-amber-100">
          {result.totalChests} Chest{result.totalChests === 1 ? "" : "s"} possible
        </h2>
        <p className="mt-2 text-amber-200/80">
          Group A: {result.chestsA} · Group B: {result.chestsB}
        </p>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-amber-200">Expected drops</h3>
        <p className="mt-1 text-sm text-amber-200/60">
          Each chest is 25% for each of its four rewards.
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {result.expectedDrops
            .filter((drop) => drop.expected > 0)
            .map((drop) => (
              <li
                key={drop.itemId}
                className="rounded-md border border-amber-900/40 bg-[#241c14] px-3 py-2 text-sm text-amber-100"
              >
                <span className="text-red-300">{drop.name}</span>
                <span className="float-right text-amber-200/70">
                  {drop.expected.toFixed(2)}
                </span>
              </li>
            ))}
        </ul>
      </div>

      {result.crafts.length > 0 ? (
        <div>
          <h3 className="text-lg font-semibold text-amber-200">Craft these</h3>
          <ol className="mt-3 space-y-2">
            {result.crafts.map((step) => (
              <li
                key={step.itemId}
                className="rounded-md border border-amber-900/40 bg-[#241c14] px-3 py-2 text-sm text-amber-100"
              >
                <span className="font-medium">{step.count}× {step.name}</span>
                <span className="mt-1 block text-amber-200/60">
                  {step.ingredients
                    .map((ingredient) => `${ingredient.qty} ${ingredient.name}`)
                    .join(" + ")}
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}

      {result.chestPlans.length > 0 ? (
        <div>
          <h3 className="text-lg font-semibold text-amber-200">Open these chests</h3>
          <ul className="mt-3 space-y-2">
            {result.chestPlans.map((plan) => (
              <li
                key={plan.recipe.id}
                className="rounded-md border border-red-900/50 bg-[#241c14] px-3 py-2 text-sm text-amber-100"
              >
                <span className="font-medium">
                  {plan.count}× Group {plan.recipe.group}
                </span>
                <span className="mt-1 block text-amber-200/60">{plan.recipe.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {leftoverItems.length > 0 ? (
        <div>
          <h3 className="text-lg font-semibold text-amber-200">Leftover</h3>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {leftoverItems.map(({ item, count }) => (
              <li key={item.id} className="text-sm text-amber-200/80">
                {count}× {item.name}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export default function ChestCalculator() {
  const [fields, setFields] = useState<Record<ItemId, string>>(emptyFields);
  const [preference, setPreference] = useState<Preference>("none");
  const [result, setResult] = useState<SolveResult | null>(null);

  const owned = useMemo(() => inventoryFromFields(fields), [fields]);

  function setField(id: ItemId, value: string) {
    setFields((current) => ({ ...current, [id]: value }));
  }

  function onCalculate(event: FormEvent) {
    event.preventDefault();
    setResult(solve(owned, preference));
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10">
      <header className="mb-8">
        <p className="text-sm uppercase tracking-[0.2em] text-amber-500/80">
          Cursor Test Project
        </p>
        <h1 className="mt-2 text-4xl font-semibold text-amber-50">Chest Calculator</h1>
        <p className="mt-3 max-w-2xl text-amber-200/75">
          Enter what you have: I&apos;ll find the maximum number of Mythic chests and
          what to craft. Only Group A and Group B chests are included.
        </p>
      </header>

      <form
        onSubmit={onCalculate}
        className="rounded-xl border border-amber-800/40 bg-[#221910] p-5 shadow-xl shadow-black/40 sm:p-7"
      >
        {TIER_SECTIONS.map((section) => (
          <fieldset key={section.key} className="mb-8">
            <legend className="mb-4 text-lg font-semibold text-amber-100">
              {section.title}
            </legend>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {ITEMS_BY_TIER[section.key].map((item) => (
                <ItemField
                  key={item.id}
                  item={item}
                  value={fields[item.id]}
                  onChange={(value) => setField(item.id, value)}
                />
              ))}
            </div>
          </fieldset>
        ))}

        <fieldset className="mb-6">
          <legend className="mb-2 text-lg font-semibold text-amber-100">
            Item you want most
          </legend>
          <p className="mb-3 text-sm text-amber-200/65">
            Each Chest drops one random item out of 4, depending on the recipe
            group used. Exact odds are unknown; here it&apos;s assumed 25% each.
          </p>
          <select
            value={preference}
            onChange={(event) => setPreference(event.target.value as Preference)}
            className="h-11 w-full rounded-md border border-amber-900/50 bg-[#1a140f] px-3 text-amber-50 outline-none ring-amber-400/40 focus:border-amber-400 focus:ring-2"
          >
            <option value="none">No preference</option>
            <optgroup label="Group A (Broadsword / Buckler / Dragon Seal / Memorial Slate)">
              {DROPS_A.map((id) => (
                <option key={id} value={id}>
                  {ITEM_BY_ID[id].name}
                </option>
              ))}
            </optgroup>
            <optgroup label="Group B (Ruby Cup / Heart of Cleansing / Tideblade / Arcane Key)">
              {DROPS_B.map((id) => (
                <option key={id} value={id}>
                  {ITEM_BY_ID[id].name}
                </option>
              ))}
            </optgroup>
          </select>
        </fieldset>

        <button
          type="submit"
          className="h-12 w-full rounded-lg bg-amber-400 text-lg font-semibold text-[#2a1c0f] transition hover:bg-amber-300"
        >
          Calculate
        </button>
      </form>

      {result ? <ResultPanel result={result} /> : null}
    </div>
  );
}
