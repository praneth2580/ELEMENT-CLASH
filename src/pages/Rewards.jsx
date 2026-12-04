import React, { useState } from "react";
import Icon from "../components/Icon";
import { Button, Chip, Modal, Panel, Screen, SectionTitle } from "../components/ui";
import { chestContents, chestTier, trackStatus } from "../scripts/rewards";
import { useProfile } from "../state/ProfileContext";
import Tip from "../components/Tip";

const PREVIEW = 8;

/** The chest as a bright tile in its tier's colour. */
function ChestIcon({ n, size = "1.75rem", box = "3.25rem", className = "" }) {
  const tier = chestTier(n);
  return (
    <span
      className={`flex shrink-0 items-center justify-center rounded-[0.9rem] border-[3px] border-outline text-white ${className}`}
      style={{
        width: box,
        height: box,
        background: tier.color,
        boxShadow: `inset 0 -5px 0 color-mix(in srgb, ${tier.color} 60%, #000), inset 0 3px 0 rgba(255,255,255,.4)`,
      }}
    >
      <Icon name={tier.mythic ? "crown" : "pack"} size={size} className="drop-shadow-[0_2px_0_#0b1b45]" />
    </span>
  );
}

function Contents({ c }) {
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-extrabold">
      <span className="tabular text-cyan-300">
        +{c.shards} <Icon name="shard" />
      </span>
      {c.packs > 0 && (
        <span className="text-fuchsia-300">
          <Icon name="pack" /> {c.packs} pack{c.packs > 1 ? "s" : ""}
        </span>
      )}
      {c.title && (
        <span className="text-amber-300">
          <Icon name="crown" /> “{c.title}”
        </span>
      )}
      {c.jackpot && <span className="font-black text-amber-400">Jackpot ×3</span>}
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
              <div className="text-[11px] font-black uppercase tracking-wide text-amber-400">Essence</div>
              <div className="tabular font-display text-4xl text-fuchsia-300">{status.essence.toLocaleString()}</div>
            </div>
            <p className="max-w-md text-sm text-slate-300">
              Every duel earns Essence — more for tougher foes, modifiers and deep Rift runs. Essence fills an endless track of chests: each costs a
              little more and holds a little more.
            </p>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <ChestIcon n={status.next.n} box="3.75rem" size="2rem" className={status.ready > 0 ? "animate-bounce" : ""} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="ec-title text-base">
                  Chest {status.next.n} · <span style={{ color: chestTier(status.next.n).color }}>{chestTier(status.next.n).name}</span>
                </span>
              </div>
              <div
                className="relative mt-1 h-6 overflow-hidden rounded-full border-[3px] border-outline bg-slate-950"
                role="progressbar"
                aria-label="Next chest"
                aria-valuenow={Math.round(status.next.progress * 100)}
              >
                <div
                  className="h-full rounded-full bg-violet-500 shadow-[inset_0_-3px_0_#5f22b8,inset_0_2px_0_rgba(255,255,255,.45)] transition-all duration-500"
                  style={{ width: `${Math.min(100, status.next.progress * 100)}%` }}
                />
                <span className="tabular absolute inset-0 flex items-center justify-center font-display text-xs leading-none text-white">
                  {status.next.into} / {status.next.cost}
                </span>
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
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
            {Array.from({ length: PREVIEW }, (_, i) => status.claimed + 1 + i).map((n) => {
              const tier = chestTier(n);
              const ready = n <= status.earned;
              return (
                <li
                  key={n}
                  className={`relative flex flex-col items-center gap-1.5 rounded-[1rem] border-[3px] border-outline px-2 pb-2.5 pt-3 text-center shadow-[inset_0_3px_0_rgba(255,255,255,.07)] ${
                    ready ? "bg-slate-800 ring-[3px] ring-inset ring-violet-400" : "bg-slate-950"
                  }`}
                >
                  {ready && (
                    <span className="absolute -right-1.5 -top-2 rounded-full border-2 border-outline bg-violet-500 px-2 py-px font-display text-[11px] uppercase tracking-wide text-white shadow-[inset_0_-2px_0_#5f22b8]">
                      Ready
                    </span>
                  )}
                  <ChestIcon n={n} size="1.6rem" box="3.25rem" className={ready ? "animate-bounce" : ""} />
                  <span className="text-[11px] font-black uppercase tracking-wide text-amber-400">{tier.name}</span>
                  <span className="ec-title -mt-1 text-base">Chest {n}</span>
                  <span className="[&>span]:justify-center">
                    <Contents c={chestContents(n)} />
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs font-extrabold text-slate-300">…and on forever: Bronze, Silver, Gold, Platinum, Diamond, then Mythic I, II, III…</p>
        </Panel>

        <Panel className="p-4 sm:p-5">
          <SectionTitle icon="crown">Titles</SectionTitle>
          {track.titles.length === 0 ? (
            <p className="text-sm text-slate-300">Every fifth chest grants a new title to show beside your name.</p>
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
              <ChestIcon n={opened.n} size="3rem" box="6rem" className="reward-pop rounded-[1.4rem]" />
            </div>
            <div className="flex justify-center">
              <Contents c={opened} />
            </div>
            {opened.title && <p className="text-sm text-slate-300">Wear your new title from the Titles list.</p>}
            <Button variant="success" size="lg" className="w-full" onClick={() => setOpened(null)}>
              Nice
            </Button>
          </div>
        )}
      </Modal>
    </Screen>
  );
}
