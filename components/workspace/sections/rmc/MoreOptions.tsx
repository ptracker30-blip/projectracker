"use client";

import { useState } from "react";
import { FiChevronDown } from "react-icons/fi";
import { field } from "../labour-simple/shared";
import { Collapse } from "./Collapse";

/** Folded away: wastage (5% unless changed) and a note. Most people never open it. */
export function MoreOptions({ wastage, note, onWastage, onNote }: { wastage: string; note: string; onWastage: (v: string) => void; onNote: (v: string) => void }) {
    const [open, setOpen] = useState(false);
    return (
        <div className="overflow-hidden rounded-2xl border border-[#E8E8E6] bg-white shadow-[0_1px_2px_rgba(17,17,17,0.04)]">
            <button
                type="button"
                onClick={() => setOpen(!open)}
                aria-expanded={open}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-[#FAFAF9] active:bg-[#F3F3F1]"
            >
                <span className="flex-1 text-[15px] text-[#111111]">Wastage and note</span>
                <span className="text-sm text-[#666666]">{wastage || 0}% wastage</span>
                <FiChevronDown aria-hidden className={`text-[#8C8C8C] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? "rotate-180" : ""}`} />
            </button>
            <Collapse open={open}>
                <div className="space-y-3 border-t border-[#EFEFED] px-4 py-3">
                    <label className="flex items-center justify-between gap-3 text-[15px] text-[#111111]">
                        Wastage
                        <span className="flex items-center gap-1.5 text-sm text-[#666666]">
                            <input type="number" inputMode="decimal" min="0" max="50" step="0.5" value={wastage} onChange={(e) => onWastage(e.target.value)} className={`${field} w-20 text-right`} />%
                        </span>
                    </label>
                    <input value={note} onChange={(e) => onNote(e.target.value)} maxLength={500} placeholder="Note, e.g. pour on Saturday morning" className={field} aria-label="Note" />
                </div>
            </Collapse>
        </div>
    );
}