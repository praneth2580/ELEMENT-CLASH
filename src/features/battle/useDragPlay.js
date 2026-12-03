// Drag a card out of your hand to play it: onto the table (or the enemy) to
// play it, onto an enemy unit to aim an attack at it, onto the swap slot to
// trade it for a new card. Works with a mouse, a pen or a finger (pointer
// events). A press that doesn't move is still a click / tap.
//
// Drop targets are any element with data-drop="table" | "swap" | "unit:<uid>".

import { useCallback, useEffect, useRef, useState } from "react";

const START_DISTANCE = 10; // px before a press becomes a drag

export default function useDragPlay({ enabled, onDrop }) {
  const [drag, setDrag] = useState(null); // { index, x, y, over, dx, dy }
  const press = useRef(null);
  const suppressClick = useRef(false);
  const dropRef = useRef(onDrop);
  dropRef.current = onDrop;

  // A turn ending (or anything disabling play) drops whatever is being dragged.
  useEffect(() => {
    if (!enabled) {
      press.current = null;
      setDrag(null);
    }
  }, [enabled]);

  const bind = useCallback(
    (index) => ({
      onPointerDown(e) {
        if (!enabled || (e.pointerType === "mouse" && e.button !== 0)) return;
        const r = e.currentTarget.getBoundingClientRect();
        press.current = { index, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left - r.width / 2, dy: e.clientY - r.top - r.height / 2, id: e.pointerId, moved: false };
        e.currentTarget.setPointerCapture?.(e.pointerId);
      },
      onPointerMove(e) {
        const p = press.current;
        if (!p || p.id !== e.pointerId) return;
        if (!p.moved && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < START_DISTANCE) return;
        p.moved = true;
        const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-drop]");
        setDrag({ index: p.index, x: e.clientX, y: e.clientY, over: hit?.dataset.drop ?? null, dx: p.dx, dy: p.dy });
      },
      onPointerUp(e) {
        const p = press.current;
        press.current = null;
        if (!p || p.id !== e.pointerId) return;
        if (p.moved) {
          suppressClick.current = true; // the click that follows a drag isn't a tap
          setTimeout(() => (suppressClick.current = false), 0);
          const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-drop]");
          setDrag(null);
          dropRef.current(p.index, hit?.dataset.drop ?? null);
        }
      },
      onPointerCancel() {
        press.current = null;
        setDrag(null);
      },
      onClickCapture(e) {
        if (suppressClick.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      },
      // Native image/text dragging would fight ours.
      onDragStart: (e) => e.preventDefault(),
    }),
    [enabled]
  );

  return { drag, bind };
}
