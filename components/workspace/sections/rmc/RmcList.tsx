"use client";

import { FiArchive, FiCheckCircle } from "react-icons/fi";
import { mixTotals } from "@/lib/rmc/calc";
import type { RmcCalc } from "@/lib/rmc/api";
import { mono, shortDay } from "../labour-simple/shared";

const grades = (c: RmcCalc) => mixTotals(c.pours, c.wastagePct).grades.map((g) => (/^M\d/.test(g.mix) ? g.mix : `Custom ${g.mix}`)).join(", ");
const m3 = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** The saved calculations: name, grades, concrete to order, cement for a site mix, and whether it went to Materials */
export function RmcList({ items, onOpen, onArchive, busyId }: { items: RmcCalc[]; onOpen: (c: RmcCalc) => void; onArchive: (c: RmcCalc) => void; busyId: string | null }) {
    return (
        <ul className={`${mono.card} divide-y divide-[#EFEFED] overflow-hidden`}>
            {items.map((c) => (
                <li key={c.id} className="flex items-center gap-2 px-4 py-3 hover:bg-[#FAFAF9]">
                    <button type="button" onClick={() => onOpen(c)} className={`min-w-0 flex-1 text-left ${mono.ring} rounded-lg`}>
                        <span className="block truncate font-semibold text-[#111111]">{c.title}</span>
                        <span className="block text-xs text-[#666666]">
                            {grades(c)} · {m3(c.orderM3)} m³ to order · {c.cementBags.toLocaleString("en-IN")} bags cement if mixed on site · {shortDay(c.createdAt.slice(0, 10))}
                        </span>
                        {c.addedToMaterialsAt && (
                            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#E1F5EE] px-2 py-0.5 text-xs text-[#0F6E56]">
                                <FiCheckCircle aria-hidden /> In Materials ({c.addedAs === "RMC" ? "ready-mix" : "site mix"})
                            </span>
                        )}
                    </button>
                    <button type="button" onClick={() => onArchive(c)} disabled={busyId === c.id} className={mono.icon} aria-label={`Archive ${c.title}`} title="Archive">
                        <FiArchive aria-hidden />
                    </button>
                </li>
            ))}
        </ul>
    );
}