"use client";

import { useEffect, useRef, useState } from "react";

const reduce = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** A number that glides to its new value (about a third of a second) instead of jumping, like a premium dashboard */
export function AnimatedNumber({ value, digits = 2 }: { value: number; digits?: number }) {
    const [shown, setShown] = useState(value);
    const from = useRef(value);

    useEffect(() => {
        const start = from.current;
        if (start === value) return;
        let frame = 0;
        if (reduce()) {
            // No gliding: show the new value on the next frame
            frame = requestAnimationFrame(() => {
                from.current = value;
                setShown(value);
            });
            return () => cancelAnimationFrame(frame);
        }
        const began = performance.now();
        const step = (now: number) => {
            const t = Math.min(1, (now - began) / 350);
            const eased = 1 - Math.pow(1 - t, 3);
            const v = start + (value - start) * eased;
            from.current = v;
            setShown(v);
            if (t < 1) frame = requestAnimationFrame(step);
        };
        frame = requestAnimationFrame(step);
        return () => cancelAnimationFrame(frame);
    }, [value]);

    return <>{shown.toLocaleString("en-IN", { maximumFractionDigits: digits, minimumFractionDigits: 0 })}</>;
}