// Developer showcase: card art for every element and type, every rarity,
// card states, the card back, and every opponent portrait.
import React from "react";
import Card, { CardBack } from "../components/Card";
import Portrait, { PLAYER_PORTRAIT } from "../components/Portrait";
import { Screen } from "../components/ui";
import { CARDS, ELEMENT_ORDER, RARITY_ORDER, TYPE_ORDER } from "../scripts/cardPool";
import { OPPONENTS } from "../scripts/opponents";
import "../Card.css";

export default function CardsDemo() {
  const byElementType = ELEMENT_ORDER.flatMap((el) =>
    TYPE_ORDER.map((type) => CARDS.find((c) => c.element === el && c.type === type))
  ).filter(Boolean);
  const byRarity = RARITY_ORDER.map((r) => CARDS.find((c) => c.rarity === r)).filter(Boolean);

  return (
    <Screen title="Showcase" back="/settings" backLabel="Settings" wide>
      <h2 className="mb-3 text-lg font-semibold">Elements × types</h2>
      <div className="flex flex-wrap gap-4">
        {byElementType.map((card) => (
          <Card key={card.id} {...card} size="sm" />
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Rarities and states</h2>
      <div className="flex flex-wrap items-end gap-4">
        {byRarity.map((card) => (
          <Card key={card.id} {...card} />
        ))}
        <Card {...byRarity[0]} specialReady />
        <Card {...byRarity[1]} locked count="0/3" size="sm" />
        <Card {...byRarity[2]} badge="NEW" matchup="strong" displayValue={byRarity[2].value + 8} size="sm" />
        <CardBack size="sm" />
      </div>

      <h2 className="mb-3 mt-8 text-lg font-semibold">Portraits</h2>
      <div className="flex flex-wrap gap-6">
        {[{ id: "you", name: "You", portrait: PLAYER_PORTRAIT }, ...OPPONENTS].map((o) => (
          <figure key={o.id} className="flex flex-col items-center gap-2">
            <Portrait portrait={o.portrait} size={140} title={o.name} />
            <figcaption className="text-sm text-slate-300">{o.name}</figcaption>
          </figure>
        ))}
      </div>
    </Screen>
  );
}
