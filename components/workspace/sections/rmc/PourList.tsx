"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { FiChevronDown, FiPlus } from "react-icons/fi";
import { gradeLabel, pourVolume } from "@/lib/rmc/calc";
import { field, num } from "../labour-simple/shared";
import { AnimatedNumber } from "./AnimatedNumber";
import { Collapse } from "./Collapse";
import { blankPour, gradeRatioText, pourOf, type PourDraft, type Unit } from "./draft";
import { GradeChips } from "./GradeChips";
import { RatioBoxes } from "./RatioBoxes";

const n = (v: number, d = 2) => v.toLocaleString("en-IN", { maximumFractionDigits: d });
const BOXES = [
    ["l", "Length"],
    ["w", "Width"],
    ["d", "Depth"],
    ["c", "How many"],
] as const;

/** One pour: the row (grade tag, name, size, m³), and below it the editor, gliding open when the row is tapped */
const PourRow = memo(function PourRow({
    p,
    unit,
    open,
    onToggle,
    onSet,
    onRemove,
}: {
    p: PourDraft;
    unit: Unit;
    open: boolean;
    onToggle: (key: string) => void;
    onSet: (key: string, part: Partial<PourDraft>) => void;
    onRemove: (key: string) => void;
}) {
    const v = pourOf(p, unit);
    const typed = (k: "l" | "w" | "d") => n(num(p[k]), 3);
    const box = useRef<HTMLDivElement>(null);

    // A pour that has just been opened slides into view
    useEffect(() => {
        if (open) setTimeout(() => box.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 120);
    }, [open]);

    return (
        <div ref={box} className="border-b border-[#EFEFED] animate-[rmcRowIn_260ms_ease-out] motion-reduce:animate-none">
            <button
                type="button"
                onClick={() => onToggle(p.key)}
                aria-expanded={open}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#FAFAF9] active:bg-[#F3F3F1] focus:outline-none focus-visible:bg-[#F7F7F5] ${open ? "bg-[#FAFAF9]" : ""}`}
            >
                <span className="w-16 shrink-0 rounded-full bg-[#F1F1EF] px-2 py-0.5 text-center text-xs font-semibold text-[#111111]">{gradeLabel(p.grade)}</span>
                <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] text-[#111111]">{p.name || "New pour"}</span>
                    <span className="block text-xs text-[#666666]">
                        {typed("l")} × {typed("w")} × {typed("d")} {unit}
                        {v.count > 1 ? ` · ${v.count} nos` : ""}
                    </span>
                </span>
                <span className="shrink-0 text-sm tabular-nums text-[#666666]">
                    <AnimatedNumber value={pourVolume(v)} /> m³
                </span>
                <FiChevronDown aria-hidden className={`shrink-0 text-[#8C8C8C] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "rotate-180" : ""}`} />
            </button>

            <Collapse open={open}>
                <div className="grid grid-cols-2 gap-3 px-4 pb-4 pt-1 sm:grid-cols-4">
                    <label className="col-span-2 flex flex-col gap-1 text-xs text-[#666666] sm:col-span-4">
                        Name
                        <input value={p.name} onChange={(e) => onSet(p.key, { name: e.target.value })} placeholder="Roof slab" className={field} />
                    </label>
                    {BOXES.map(([k, label]) => (
                        <label key={k} className="flex flex-col gap-1 text-xs text-[#666666]">
                            {k === "c" ? label : `${label} (${unit})`}
                            <input
                                type="number"
                                inputMode="decimal"
                                min="0"
                                step={k === "c" ? "1" : "0.01"}
                                value={p[k]}
                                onChange={(e) => onSet(p.key, { [k]: e.target.value })}
                                className={`${field} text-center tabular-nums`}
                            />
                        </label>
                    ))}
                    <div className="col-span-2 sm:col-span-4">
                        <p className="mb-1.5 text-xs text-[#666666]">Grade</p>
                        <GradeChips value={p.grade} onChange={(g) => onSet(p.key, { grade: g, ratio: gradeRatioText(g, p.ratio) })} />
                    </div>
                    {p.grade === "CUSTOM" && (
                        <div className="col-span-2 sm:col-span-3">
                            <RatioBoxes value={p.ratio} onChange={(ratio) => onSet(p.key, { ratio })} />
                        </div>
                    )}
                    <div className="col-span-2 flex justify-end sm:col-span-4">
                        <button type="button" onClick={() => onRemove(p.key)} className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#B3261E] transition-colors hover:bg-[#FCEDEC]">
                            Remove pour
                        </button>
                    </div>
                </div>
            </Collapse>
        </div>
    );
});

type Update = (change: (pours: PourDraft[]) => PourDraft[]) => void;

/** The pours as a tidy list. Tap a row to change it; only one is open at a time, so the list stays short. */
export function PourList({ pours, unit, update }: { pours: PourDraft[]; unit: Unit; update: Update }) {
    const [open, setOpen] = useState<string | null>(pours.length === 1 && !pours[0]!.name ? pours[0]!.key : null);

    // Steady handlers (they never change), so typing in one pour doesn't redraw the others
    const toggle = useCallback((key: string) => setOpen((o) => (o === key ? null : key)), []);
    const set = useCallback((key: string, part: Partial<PourDraft>) => update((list) => list.map((p) => (p.key === key ? { ...p, ...part } : p))), [update]);
    const remove = useCallback(
        (key: string) => {
            update((list) => (list.length > 1 ? list.filter((p) => p.key !== key) : [blankPour(list.find((p) => p.key === key))]));
            setOpen(null);
        },
        [update]
    );
    const add = () => {
        const p = blankPour(pours[pours.length - 1]);
        update((list) => [...list, p]);
        setOpen(p.key);
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-[#E8E8E6] bg-white shadow-[0_1px_2px_rgba(17,17,17,0.04)]">
            {pours.map((p) => (
                <PourRow key={p.key} p={p} unit={unit} open={open === p.key} onToggle={toggle} onSet={set} onRemove={remove} />
            ))}
            <button type="button" onClick={add} className="flex w-full items-center gap-2 px-4 py-3 text-[15px] font-medium text-[#185FA5] transition-colors duration-150 hover:bg-[#FAFAF9] active:bg-[#F3F3F1]">
                <FiPlus aria-hidden /> Add a pour
            </button>
            <style>{`@keyframes rmcRowIn { from { opacity: 0; transform: translateY(-4px) } to { opacity: 1; transform: none } }`}</style>
        </div>
    );
}