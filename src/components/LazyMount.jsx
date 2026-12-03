// Renders its children only once they're about to scroll into view; until then
// an empty slot of the same size holds their place. A card is a few hundred
// elements of SVG art, so building a grid of 130 at once froze phones for
// seconds — this way only the cards near the screen are built, and the rest as
// you scroll to them (and they stay built after that).

import React, { useEffect, useRef, useState } from "react";

const supported = typeof window !== "undefined" && "IntersectionObserver" in window;

export default function LazyMount({ children, size = "sm", rootMargin = "600px 0px" }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(!supported);

  useEffect(() => {
    if (shown) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [shown, rootMargin]);

  if (shown) return children;
  return <div ref={ref} className={`card card-slot size-${size}`} aria-hidden="true" />;
}
