import React from "react";
import { ELEMENT_ORDER, RARITY_ORDER, SORT_OPTIONS, TYPE_ORDER } from "../scripts/cardPool";
import Icon from "./Icon";
import { Chip, ElementIcon } from "./ui";

export const EMPTY_FILTERS = { search: "", element: "", type: "", rarity: "", sort: "element" };

const TYPE_ICONS = { Attack: "sword", Defend: "shield", Heal: "heart" };

/** A native <select> dressed as a chunky filter pill. `active` fills it bright blue, like a pressed Chip. */
export function PillSelect({ active = false, className = "", children, ...props }) {
  return (
    <span className={`relative inline-flex shrink-0 ${className}`}>
      <select
        {...props}
        className={`h-10 w-full min-w-0 cursor-pointer appearance-none rounded-full border-[3px] border-outline py-1 pl-3.5 pr-9 text-[0.85rem] font-extrabold transition-[background-color,color] focus:outline-none focus-visible:border-amber-400 disabled:cursor-not-allowed disabled:opacity-50 sm:h-9 ${
          active
            ? "bg-[#1f86ff] text-white shadow-[inset_0_-3px_0_#0b58c2,inset_0_2px_0_rgba(255,255,255,.3)]"
            : "bg-slate-900 text-slate-100 shadow-[inset_0_-3px_0_#0e2356,inset_0_2px_0_rgba(255,255,255,.1)] hover:bg-slate-800"
        }`}
      >
        {children}
      </select>
      <span
        className={`pointer-events-none absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border-2 border-outline text-white ${
          active ? "bg-[#0b58c2]" : "bg-slate-950"
        }`}
        aria-hidden="true"
      >
        <Icon name="chevronDown" strokeWidth={3} className="drop-shadow-[0_1px_0_#0b1b45]" />
      </span>
    </span>
  );
}

/** Chunky search field with a leading magnifier. */
export function SearchInput({ className = "", ...props }) {
  return (
    <label className={`relative block min-w-0 ${className}`}>
      <Icon
        name="search"
        size="1.15rem"
        strokeWidth={2.6}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300"
      />
      <input
        type="search"
        className="ec-input h-12 !rounded-full pl-10 text-[0.95rem] shadow-[inset_0_3px_0_rgba(0,0,0,.3),0_3px_0_#0b1b45] placeholder:text-slate-400 sm:h-11"
        {...props}
      />
    </label>
  );
}

/** A chunky divider between groups of pills. */
export const PillDivider = () => <span className="mx-1 h-7 w-[3px] shrink-0 rounded-full bg-outline/60" aria-hidden="true" />;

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
      <div className="no-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 py-0.5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {ELEMENT_ORDER.map((el) => (
          <Chip key={el} active={filters.element === el} onClick={() => toggle("element", el)}>
            <ElementIcon element={el} /> {el}
          </Chip>
        ))}
        <PillDivider />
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
