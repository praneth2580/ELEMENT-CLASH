import React, { useState } from "react";
import Icon from "../components/Icon";
import { Button, Chip, Modal, Panel, Screen, SectionTitle } from "../components/ui";
import { chestContents, chestTier, trackStatus } from "../scripts/rewards";
import { useProfile } from "../state/ProfileContext";
import Tip from "../components/Tip";

const PREVIEW = 8;

function ChestIcon({ n, size = "1.75rem" }) {
  const tier = chestTier(n);
  return (
    <span className="flex items-center justify-center rounded-md border bg-slate-950" style={{ borderColor: tier.color, color: tier.color, width: "2.75rem", height: "2.75rem" }}>
      <Icon name={tier.mythic ? "crown" : "pack"} size={size} />
    </span>
  );
}

function Contents({ c }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm">
      <span className="text-cyan-200">
        +{c.shards} <Icon name="shard" />
      </span>
      {c.packs > 0 && (
        <span className="text-fuchsia-200">
          <Icon name="pack" /> {c.packs} pack{c.packs > 1 ? "s" : ""}
        </span>
      )}
      {c.title && (
        <span className="text-amber-200">
          <Icon name="crown" /> “{c.title}”
        </span>
      )}
      {c.jackpot && <span className="font-bold text-amber-300">Jackpot ×3</span>}
    </span>
  );
}

export default function Rewards() {
  const { profile, claimChest, setTitle } = useProfile();
  const status = trackStatus(profile);
  const [opened, setOpened] = useState(null);
  const track = profile.track;

  return (
    <Screen title="Rewards">
      <div className="space-y-4">
        <Tip id="rewards" title="Rewards never run out">
          Every duel earns Essence. Each full bar opens a chest, and the track goes on forever. Titles you earn can be worn — they show beside
          your name in battle.
        </Tip>
        <Panel gold className="p-4 sm:p-5">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <div className="ec-label !text-fuchsia-300">Essence</div>
              <div className="font-display text-3xl font-bold text-fuchsia-100">{status.essence.toLocaleString()}</div>
            </div>
            <p className="max-w-md text-sm text-slate-400">
              Every duel earns Essence — more for tougher foes, modifiers and deep Rift runs. Essence fills an endless track of chests: each costs a
              little more and holds a little more.
            </p>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <ChestIcon n={status.next.n} />
            <div className="min-w-0 flex-1">
              <div className="flex justify-between text-sm">
                <span className="text-slate-200">
                  Chest {status.next.n} · <span style={{ color: chestTier(status.next.n).color }}>{chestTier(status.next.n).name}</span>
                </span>
                <span className="text-slate-400">
                  {status.next.into} / {status.next.cost}
                </span>
              </div>
              <div className="mt-1 h-3 overflow-hidden rounded-sm border border-slate-700 bg-slate-950" role="progressbar" aria-label="Next chest" aria-valuenow={Math.round(status.next.progress * 100)}>
                <div className="h-full bg-gradient-to-r from-fuchsia-700 to-fuchsia-400" style={{ width: `${Math.min(100, status.next.progress * 100)}%` }} />
              </div>
            </div>
          </div>

          <Button
            variant="primary"
            size="lg"
            className="mt-4 w-full sm:w-auto"
            disabled={status.ready <= 0}
            onClick={() => setOpened(claimChest())}
            data-sfx="chest"
          >
            <Icon name="pack" /> {status.ready > 0 ? `Open chest ${status.claimed + 1}${status.ready > 1 ? ` (${status.ready} ready)` : ""}` : "No chest ready yet"}
          </Button>
        </Panel>

        <Panel className="p-4 sm:p-5">
          <SectionTitle icon="map">The road ahead</SectionTitle>
          <ul className="space-y-2">
            {Array.from({ length: PREVIEW }, (_, i) => status.claimed + 1 + i).map((n) => {
              const tier = chestTier(n);
              return (
                <li key={n} className={`flex items-center gap-3 rounded border px-3 py-2 ${n <= status.earned ? "border-fuchsia-500/60 bg-fuchsia-500/10" : "border-slate-800"}`}>
                  <ChestIcon n={n} size="1.25rem" />
                  <span className="w-28 shrink-0 text-sm">
                    <b className="text-slate-100">Chest {n}</b>
                    <br />
                    <span style={{ color: tier.color }}>{tier.name}</span>
                  </span>
                  <Contents c={chestContents(n)} />
                  {n <= status.earned && <span className="ml-auto text-xs font-bold uppercase text-fuchsia-300">Ready</span>}
                </li>
              );
            })}
          </ul>
          <p className="mt-2 text-xs text-slate-500">…and on forever: Bronze, Silver, Gold, Platinum, Diamond, then Mythic I, II, III…</p>
        </Panel>

        <Panel className="p-4 sm:p-5">
          <SectionTitle icon="crown">Titles</SectionTitle>
          {track.titles.length === 0 ? (
            <p className="text-sm text-slate-400">Every fifth chest grants a new title to show beside your name.</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              <Chip active={!track.activeTitle} onClick={() => setTitle(null)}>
                No title
              </Chip>
              {track.titles.map((t) => (
                <Chip key={t} active={track.activeTitle === t} onClick={() => setTitle(t)}>
                  {t}
                </Chip>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Modal open={Boolean(opened)} onClose={() => setOpened(null)} title={opened ? `Chest ${opened.n} · ${opened.tier.name}` : ""}>
        {opened && (
          <div className="space-y-4 text-center">
            <div className="flex justify-center">
              <ChestIcon n={opened.n} size="2rem" />
            </div>
            <div className="flex justify-center">
              <Contents c={opened} />
            </div>
            {opened.title && <p className="text-sm text-slate-400">Wear your new title from the Titles list.</p>}
            <Button className="w-full" onClick={() => setOpened(null)}>
              Nice
            </Button>
          </div>
        )}
      </Modal>
    </Screen>
  );
}
