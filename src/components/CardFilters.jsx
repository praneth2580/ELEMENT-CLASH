import React from "react";
import { ELEMENT_ORDER, RARITY_ORDER, SORT_OPTIONS, TYPE_ORDER } from "../scripts/cardPool";
import Icon from "./Icon";
import { Chip, ElementIcon } from "./ui";

export const EMPTY_FILTERS = { search: "", element: "", type: "", rarity: "", sort: "element" };

const TYPE_ICONS = { Attack: "sword", Defend: "shield", Heal: "heart" };

export default function CardFilters({ filters, onChange, children }) {
  const set = (key, value) => onChange({ ...filters, [key]: value });
  const toggle = (key, value) => set(key, filters[key] === value ? "" : value);

  return (
    <div className="ec-panel space-y-2 p-3 sm:space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="search"
          value={filters.search}
          onChange={(e) => set("search", e.target.value)}
          placeholder="Search cards or effects…"
          aria-label="Search cards"
          className="ec-input min-w-0 flex-1 text-sm placeholder:text-slate-500"
        />
        <div className="grid grid-cols-2 gap-2 sm:flex">
        <select
          value={filters.rarity}
          onChange={(e) => set("rarity", e.target.value)}
          aria-label="Rarity"
          className="ec-input min-w-0 px-2 text-sm"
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
          className="ec-input min-w-0 px-2 text-sm"
        >
          {SORT_OPTIONS.map((s) => (
            <option key={s} value={s}>
              Sort: {s}
            </option>
          ))}
        </select>
        </div>
      </div>
      {/* Chips scroll sideways on phones instead of wrapping into a tall block */}
      <div className="no-scrollbar -mx-3 flex items-center gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        {ELEMENT_ORDER.map((el) => (
          <Chip key={el} active={filters.element === el} onClick={() => toggle("element", el)}>
            <ElementIcon element={el} /> {el}
          </Chip>
        ))}
        <span className="mx-1 hidden h-5 w-px bg-slate-700 sm:block" />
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
