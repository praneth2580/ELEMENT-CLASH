import React from "react";
import { ELEMENT_ORDER, RARITY_ORDER, SORT_OPTIONS, TYPE_ORDER } from "../scripts/cardPool";
import { ELEMENT_ICONS } from "../scripts/rules";
import { Chip } from "./ui";

export const EMPTY_FILTERS = { search: "", element: "", type: "", rarity: "", sort: "element" };

const TYPE_ICONS = { Attack: "⚔️", Defend: "🛡️", Heal: "❤️" };

export default function CardFilters({ filters, onChange, children }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });
  const toggle = (key, value) => set(key, filters[key] === value ? "" : value);

  return (
    <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/60 p-3">
      <div className="flex flex-wrap gap-2">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search cards or effects…"
          aria-label="Search cards"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
        />
        <select
          value={filters.rarity}
          onChange={(e) => set("rarity", e.target.value)}
          aria-label="Rarity"
          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm"
        >
          <option value="">All rarities</option>
          {RARITY_ORDER.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={filters.sort}
          onChange={(e) => set("sort", e.target.value)}
          aria-label="Sort by"
          className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-sm"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s} value={s}>
              Sort: {s}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {ELEMENT_ORDER.map((el) => (
          <Chip key={el} active={filters.element === el} onClick={() => toggle("element", el)}>
            {ELEMENT_ICONS[el]} {el}
          </Chip>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-slate-700 sm:block" />
        {TYPE_ORDER.map((type) => (
          <Chip key={type} active={filters.type === type} onClick={() => toggle("type", type)}>
            {TYPE_ICONS[type]} {type}
          </Chip>
        ))}
        {children}
      </div>
    </div>
  );
}
