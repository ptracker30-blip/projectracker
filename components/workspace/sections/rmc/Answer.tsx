"use client";

import { CFT_PER_M3, MIXER_M3, mixTotals } from "@/lib/rmc/calc";
import { AnimatedNumber } from "./AnimatedNumber";
import { Segmented } from "./Segmented";

type Totals = ReturnType<typeof mixTotals>;
export type How = "RMC" | "SITE";

const s = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;
const mixLabel = (mix: string) => (/^M\d/.test(mix) ? mix : `Custom ${mix}`);
const HOWS = [
    ["RMC", "Ready-mix"],
    ["SITE", "Mix on site"],
] as const;

/**
 * The answer, big at the top. A switch picks how the concrete is got: ready-mix (the m³ to order, one order per
 * grade) or mixed on site (cement bags, with sand, aggregate and water, all pours added together). Numbers glide to
 * their new values as you type.
 */
export function Answer({ totals, how, onHow }: { totals: Totals; how: How; onHow: (h: How) => void }) {
    const grades = totals.grades.length;
    return (
        <div className="rounded-3xl border border-[#E8E8E6] bg-white px-5 pb-5 pt-4 text-center shadow-[0_1px_2px_rgba(17,17,17,0.04)]">
            <div className="mb-4">
                <Segmented value={how} options={HOWS} onChange={onHow} label="How you get the concrete" />
            </div>

            {/* key: the two answers fade in when switching */}
            <div key={how} className="animate-[rmcFade_220ms_ease-out] motion-reduce:animate-none">
                {how === "RMC" ? (
                    <>
                        <p className="text-[40px] font-semibold leading-none tracking-[-0.02em] text-[#111111] tabular-nums">
                            <AnimatedNumber value={totals.orderM3} /> m³
                        </p>
                        <p className="mt-2 text-sm text-[#666666]">
                            {s(grades, "grade")} · {s(totals.mixers, "transit mixer")}
                        </p>
                        {grades > 0 && (
                            <ul className="mt-4 divide-y divide-[#E8E8E6] rounded-2xl bg-[#F7F7F5] px-3 text-left">
                                {totals.grades.map((g) => (
                                    <li key={g.mix} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                                        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#111111] ring-1 ring-[#E8E8E6]">{mixLabel(g.mix)}</span>
                                        <span className="tabular-nums text-[#666666]">
                                            <AnimatedNumber value={g.orderM3} /> m³ · {s(g.mixers, "mixer")}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <p className="mt-3 text-xs text-[#8C8C8C]">Each grade is a separate order: one truck of {MIXER_M3} m³ carries one mix.</p>
                    </>
                ) : (
                    <>
                        <p className="text-[40px] font-semibold leading-none tracking-[-0.02em] text-[#111111] tabular-nums">
                            <AnimatedNumber value={totals.cementBags} digits={0} /> bags
                        </p>
                        <p className="mt-2 text-sm text-[#666666]">
                            of cement, for <AnimatedNumber value={totals.orderM3} /> m³ in {s(grades, "grade")}
                        </p>
                        <div className="mt-4 grid grid-cols-3 gap-2">
                            {(
                                [
                                    ["Sand", totals.sandM3 * CFT_PER_M3, "cft"],
                                    ["Aggregate", totals.aggregateM3 * CFT_PER_M3, "cft"],
                                    ["Water", totals.waterL, "L"],
                                ] as const
                            ).map(([label, value, unit]) => (
                                <div key={label} className="rounded-2xl bg-[#F7F7F5] px-2 py-3">
                                    <p className="text-[17px] font-semibold tabular-nums text-[#111111]">
                                        <AnimatedNumber value={value} digits={0} /> {unit}
                                    </p>
                                    <p className="text-xs text-[#666666]">{label}</p>
                                </div>
                            ))}
                        </div>
                        <p className="mt-3 text-xs text-[#8C8C8C]">Each pour uses its own grade&apos;s mix; these are the totals.</p>
                    </>
                )}
            </div>
            <style>{`@keyframes rmcFade { from { opacity: 0; transform: translateY(4px) } to { opacity: 1; transform: none } }`}</style>
        </div>
    );
}