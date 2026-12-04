import React, { useRef, useState } from "react";
import Icon from "../../components/Icon";
import { CardBack } from "../../components/Card";
import CardView from "../../cards/rendering/CardView";
import { buttonClass } from "../../components/ui";

// Live preview: zoom, inspect (tilt with the pointer, flip to the back) and
// a phone-sized preview showing how the card reads in a duel hand.

export default function PreviewPane({ card }) {
  const [zoom, setZoom] = useState(1);
  const [inspect, setInspect] = useState(false);
  const [flipped, setFlipped] = useState(false);
  const [mobile, setMobile] = useState(false);
  const tilt = useRef(null);

  const onMove = (e) => {
    if (!inspect || !tilt.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    tilt.current.style.transform = `rotateX(${-y * 22}deg) rotateY(${x * 26 + (flipped ? 180 : 0)}deg)`;
  };
  const reset = () => {
    if (tilt.current) tilt.current.style.transform = `rotateY(${flipped ? 180 : 0}deg)`;
  };

  // Small 3D tool buttons: bright blue when switched on.
  const tool = (active) => buttonClass(active ? "secondary" : "neutral", "sm", "!min-h-[38px] min-w-[2.6rem] !px-2.5 !text-[0.8rem]");

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap justify-center gap-1.5">
        <button type="button" className={tool(false)} onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.1) * 10) / 10))} aria-label="Zoom out">
          <Icon name="zoomOut" />
        </button>
        <span className="tabular flex h-9 min-w-[3.5rem] items-center justify-center rounded-full border-[3px] border-outline bg-slate-950 px-2 font-display text-sm text-white">
          {Math.round(zoom * 100)}%
        </span>
        <button type="button" className={tool(false)} onClick={() => setZoom((z) => Math.min(1.6, Math.round((z + 0.1) * 10) / 10))} aria-label="Zoom in">
          <Icon name="zoomIn" />
        </button>
        <button type="button" className={tool(inspect)} onClick={() => { setInspect((v) => !v); reset(); }} aria-pressed={inspect}>
          <Icon name="eye" /> Inspect
        </button>
        <button
          type="button"
          className={tool(flipped)}
          aria-pressed={flipped}
          onClick={() => {
            setFlipped((f) => !f);
            if (tilt.current) tilt.current.style.transform = `rotateY(${flipped ? 0 : 180}deg)`;
          }}
        >
          <Icon name="rotate" /> Flip
        </button>
        <button type="button" className={tool(mobile)} onClick={() => setMobile((m) => !m)} aria-pressed={mobile}>
          <Icon name="phone" /> Phone
        </button>
      </div>

      {mobile ? (
        <div className="rounded-[2rem] border-[4px] border-outline bg-slate-950 p-3 shadow-[inset_0_0_0_3px_#2c4c8f,0_4px_0_rgba(11,27,69,.55)]" style={{ width: 300 }}>
          <div className="mb-2 text-center text-[11px] font-extrabold text-slate-300">Duel hand · phone</div>
          <div className="flex justify-center gap-1.5" style={{ "--hand-fs": "4.4px" }}>
            {[0, 1, 2].map((i) => (
              <CardView key={i} card={card} size="hand" />
            ))}
          </div>
          <div className="mt-3 text-center text-[11px] font-extrabold text-slate-300">Collection grid</div>
          <div className="mt-1 flex justify-center">
            <CardView card={card} size="sm" />
          </div>
        </div>
      ) : (
        <div
          className="flex items-center justify-center py-4"
          style={{ perspective: "1100px", minHeight: `${(window.innerWidth < 640 ? 270 : 360) * zoom}px` }}
          onPointerMove={onMove}
          onPointerLeave={reset}
        >
          <div style={{ transform: `scale(${zoom})`, transformOrigin: "center", transition: "transform 0.2s" }}>
            <div ref={tilt} className="relative" style={{ transformStyle: "preserve-3d", transition: "transform 0.4s cubic-bezier(0.2,0.8,0.2,1)" }}>
              <div style={{ backfaceVisibility: "hidden" }}>
                <CardView card={card} size="md" />
              </div>
              <div className="absolute inset-0" style={{ transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
                <CardBack size="md" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
