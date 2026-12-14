"use client";

import { GRADE_OPTIONS, GRADES, ratioSpaced, type Grade } from "@/lib/rmc/calc";

/** A pour's grade: one button per grade, with what the chosen one is usually used for and its mix */
export function GradeChips({ value, onChange }: { value: Grade; onChange: (g: Grade) => void }) {
    const chosen = GRADE_OPTIONS.find((o) => o.key === value);
    const fixed = GRADES[value as keyof typeof GRADES];
    return (
        <div>
            <div role="radiogroup" aria-label="Grade" className="flex flex-wrap gap-1.5">
                {GRADE_OPTIONS.map((o) => (
                    <button
                        key={o.key}
                        type="button"
                        role="radio"
                        aria-checked={o.key === value}
                        onClick={() => onChange(o.key)}
                        className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-1 ${o.key === value ? "bg-[#111111] text-white" : "border border-[#DADAD7] bg-white text-[#333333] hover:bg-[#F7F7F5]"
                            }`}
                    >
                        {o.label}
                    </button>
                ))}
            </div>
            <p className="mt-1.5 text-xs text-[#666666]">
                {chosen?.use}
                {fixed ? ` · ${ratioSpaced(fixed.ratio)}` : ""}
            </p>
        </div>
    );
}