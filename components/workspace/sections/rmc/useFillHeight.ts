"use client";

import { useEffect, useState } from "react";

/**
 * On medium and big screens (768 px and up): the height that makes a box reach exactly to the bottom of the window,
 * so the page itself does not scroll and only the box's own content does. On phones: no height (the page scrolls as
 * usual). Worked out again when the window changes size.
 *
 * Use: const [fillRef, fillHeight] = useFillHeight();  then  <div ref={fillRef} style={fillHeight ? { height: fillHeight } : undefined}>
 * (The box is kept in state, not in a ref, so nothing is read from a ref while drawing.)
 */
export function useFillHeight(bottomGap = 16) {
    const [box, setBox] = useState<HTMLElement | null>(null);
    const [height, setHeight] = useState<number | null>(null);

    useEffect(() => {
        if (!box) return;
        const measure = () => {
            if (window.innerWidth < 768) {
                setHeight(null);
                return;
            }
            const top = box.getBoundingClientRect().top + window.scrollY;
            const first = Math.max(320, window.innerHeight - top - bottomGap);
            setHeight(first);
            // Then take off anything below the box (the page's own bottom padding) that would still make the page scroll
            requestAnimationFrame(() => {
                const extra = document.documentElement.scrollHeight - window.innerHeight;
                if (extra > 0) setHeight(Math.max(320, first - extra));
            });
        };
        const first = requestAnimationFrame(measure);
        // Measure again when the window changes size, and once fonts and the header above have settled
        window.addEventListener("resize", measure);
        const late = setTimeout(measure, 400);
        void document.fonts?.ready.then(measure);
        return () => {
            window.removeEventListener("resize", measure);
            clearTimeout(late);
            cancelAnimationFrame(first);
        };
    }, [box, bottomGap]);

    return [setBox, height] as const;
}