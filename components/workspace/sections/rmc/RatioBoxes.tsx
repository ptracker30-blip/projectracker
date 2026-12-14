"use client";

import { field } from "../labour-simple/shared";
import type { RatioText } from "./draft";

const NAMES = ["Cement", "Sand", "Aggregate"] as const;

/** A custom mix: the three parts, typed in labelled boxes */
export function RatioBoxes({ value, onChange }: { value: RatioText; onChange: (v: RatioText) => void }) {
    return (
        <div className="grid grid-cols-3 gap-2">
            {NAMES.map((n, i) => (
                <label key={n} className="flex min-w-0 flex-col gap-1 text-xs text-[#666666]">
                    {n}
                    <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.25"
                        value={value[i]}
                        onChange={(e) => {
                            const next = [...value] as RatioText;
                            next[i] = e.target.value;
                            onChange(next);
                        }}
                        className={`${field} text-center`}
                    />
                </label>
            ))}
        </div>
    );
}