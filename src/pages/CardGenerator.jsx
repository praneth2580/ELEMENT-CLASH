import React, { useMemo, useState } from "react";
import Card from "../components/Card";
import { Button, Screen } from "../components/ui";
import { generateCardPool } from "../scripts/cardFactory";
import "../Card.css";

const DEFAULT_SEED = 2580; // the seed used for src/cards.json

/**
 * Developer tool: previews the card pool for a seed and copies it as JSON.
 * To change the game's cards, paste the JSON into src/cards.json.
 * Note: changing cards.json changes card ids, which resets saved collections.
 */
const CardGenerator = () => {
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [copied, setCopied] = useState(false);
  const cards = useMemo(() => generateCardPool(seed), [seed]);

  const handleCopyJSON = () => {
    navigator.clipboard
      .writeText(JSON.stringify(cards, null, 2) + "\n")
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch((err) => console.error("Copy failed", err));
  };

  return (
    <Screen title="Card Pool Generator" back="/settings" backLabel="Settings" wide>
      <div className="mb-6 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="block text-slate-400">Seed</span>
          <input
            type="number"
            value={seed}
            onChange={(e) => setSeed(Number(e.target.value) || 0)}
            className="mt-1 w-32 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5"
          />
        </label>
        <Button onClick={() => setSeed(Math.floor(Math.random() * 100000))}>🎲 Random seed</Button>
        <Button onClick={() => setSeed(DEFAULT_SEED)}>Reset to game seed</Button>
        <Button variant="primary" onClick={handleCopyJSON}>
          {copied ? "Copied!" : "Copy JSON"}
        </Button>
        <span className="text-sm text-slate-400">{cards.length} cards</span>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] justify-items-center gap-4">
        {cards.map((card) => (
          <Card key={card.id} {...card} size="sm" />
        ))}
      </div>
    </Screen>
  );
};

export default CardGenerator;
