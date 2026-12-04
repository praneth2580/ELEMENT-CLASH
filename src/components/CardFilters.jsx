import React from "react";
import { ELEMENT_ORDER, RARITY_ORDER, SORT_OPTIONS, TYPE_ORDER } from "../scripts/cardPool";
import Icon from "./Icon";
import { Chip, ElementIcon } from "./ui";

export const EMPTY_FILTERS = { search: "", element: "", type: "", rarity: "", sort: "element" };

const TYPE_ICONS = { Attack: "sword", Defend: "shield", Heal: "heart" };

/** A native <select> dressed as a filter chip. `active` fills it in paper, like a pressed Chip. */
export function PillSelect({ active = false, className = "", children, ...props }) {
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <select
        {...props}
        className={`h-9 w-full min-w-0 cursor-pointer appearance-none rounded-full py-1 pl-3 pr-8 text-[0.8rem] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-100 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 ${
          active ? "bg-slate-100 text-slate-950" : "bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-slate-100"
        }`}
      >
        {children}
      </select>
      <Icon
        name="chevronDown"
        className={`pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 ${active ? "text-slate-950" : "text-slate-500"}`}
      />
    </span>
  );
}

/** Search field with a leading magnifier. */
export function SearchInput({ className = "", ...props }) {
  return (
    <label className={`relative block min-w-0 ${className}`}>
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
      <input type="search" className="ec-input h-11 pl-9 text-sm placeholder:text-slate-500 sm:h-10" {...props} />
    </label>
  );
}

export default function CardFilters({ filters, onChange, children }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });
  const toggle = (key, value) => set(key, filters[key] === value ? "" : value);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          className="flex-1"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search cards or effects…"
          aria-label="Search cards"
        />
        <div className="flex gap-2">
          <PillSelect
            className="flex-1 sm:flex-none"
            value={filters.rarity}
            onChange={(e) => set("rarity", e.target.value)}
            aria-label="Rarity"
            active={Boolean(filters.rarity)}
          >
            <option value="">All rarities</option>
            {RARITY_ORDER.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </PillSelect>
          <PillSelect className="flex-1 sm:flex-none" value={filters.sort} onChange={(e) => set("sort", e.target.value)} aria-label="Sort by">
            {SORT_OPTIONS.map((s) => (
              <option key={s} value={s}>
                Sort: {s}
              </option>
            ))}
          </PillSelect>
        </div>
      </div>
      {/* Chips scroll sideways on phones instead of wrapping into a tall block */}
      <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {ELEMENT_ORDER.map((el) => (
          <Chip key={el} active={filters.element === el} onClick={() => toggle("element", el)}>
            <ElementIcon element={el} /> {el}
          </Chip>
        ))}
        <span className="mx-1 h-5 w-px shrink-0 bg-slate-700" aria-hidden="true" />
        {TYPE_ORDER.map((type) => (
          <Chip key={type} active={filters.type === type} onClick={() => toggle("type", type)}>
            <Icon name={TYPE_ICONS[type]} /> {type}
          </Chip>
        ))}
        {children}
      </div>
    </div>
  );
}
