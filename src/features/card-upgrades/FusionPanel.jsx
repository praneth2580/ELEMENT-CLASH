import React, { useMemo, useState } from "react";
import Icon from "../../components/Icon";
import { Button } from "../../components/ui";
import { buildFusion, fusionStatus, FUSION_MIN_LEVEL } from "../../cards/progression/cardProgression";
import CardView from "../../cards/rendering/CardView";
import { useProfile } from "../../state/ProfileContext";

// Fuse this card with another owned card of the same type. Shows the
// requirements, the synergy (if the elements form one) and a preview of the
// resulting card before anything is spent.

export default function FusionPanel({ def, onFused }) {
  const { profile, registry, fuseCards } = useProfile();
  const [partnerId, setPartnerId] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");

  const partners = useMemo(
    () =>
      registry
        .all()
        .filter((d) => d.id !== def.id && d.family === def.family && d.origin !== "custom" && (profile.collection[d.id] || 0) > 0)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [registry, def, profile.collection]
  );
  const partner = partners.find((d) => d.id === partnerId) ?? null;
  const status = partner ? fusionStatus(profile, def, partner) : null;
  // Preview uses a fixed timestamp so it doesn't change on every render.
  const preview = useMemo(() => (partner ? buildFusion(def, partner, { at: "preview" }) : null), [def, partner]);

  return (
    <div className="space-y-4 text-sm">
      <p className="leading-relaxed text-slate-400">
        Fusion combines two owned cards of the same type into a new, stronger card one rarity higher. Both need level{" "}
        {FUSION_MIN_LEVEL}+, one copy of each is consumed, and the elements must match or form a synergy. Fused cards are
        collection cards — they can't be played in duels yet.
      </p>
      <label className="block">
        <span className="ec-label">Fuse with</span>
        <select className="ec-input mt-1 text-sm" value={partnerId} onChange={(e) => { setPartnerId(e.target.value); setConfirm(false); setError(""); }}>
          <option value="">Choose a {def.family.toLowerCase()} you own…</option>
          {partners.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} — {d.element} {d.rarity}
            </option>
          ))}
        </select>
      </label>
      {partners.length === 0 && <p className="text-slate-500">You don't own another {def.family.toLowerCase()} card to fuse with.</p>}

      {status && (
        <>
          {status.synergy && (
            <p className="rounded-xl bg-slate-800/60 px-3 py-2 text-slate-300">
              <Icon name="fusion" className="text-fuchsia-400" /> <b className="text-slate-100">{status.synergy.name}</b> synergy: {status.synergy.description}
            </p>
          )}
          {status.reasons.length > 0 && (
            <ul className="space-y-1 text-rose-300">
              {status.reasons.map((r) => (
                <li key={r}>
                  <Icon name="close" /> {r}
                </li>
              ))}
            </ul>
          )}
          {preview && (
            <div className="flex flex-col items-center gap-2 border-t border-white/[.06] pt-4">
              <span className="ec-label">Result preview</span>
              <CardView card={preview} size="sm" />
            </div>
          )}
          {error && <p className="text-rose-300">{error}</p>}
          {!confirm ? (
            <Button variant={status.ok ? "primary" : "secondary"} className="w-full" disabled={!status.ok} onClick={() => setConfirm(true)}>
              <Icon name="fusion" /> Fuse · {status.cost} shards
            </Button>
          ) : (
            <div className="space-y-3 rounded-xl bg-rose-500/10 p-3">
              <p className="text-rose-200">
                This consumes one copy of {def.name} and {partner.name} and {status.cost} shards. It can't be undone.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => setConfirm(false)}>Cancel</Button>
                <Button
                  variant="danger"
                  onClick={() => {
                    try {
                      const card = fuseCards(def, partner);
                      setConfirm(false);
                      setPartnerId("");
                      onFused?.(card);
                    } catch (e) {
                      setError(e.message);
                    }
                  }}
                >
                  Fuse
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
