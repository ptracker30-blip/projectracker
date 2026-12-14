"use client";

import { useMemo, useState } from "react";
import { FiCheck } from "react-icons/fi";
import { DialogHeader, ModalDialog } from "@/components/utilites/ModalDialog";
import { useMaterialPurchases } from "@/hooks/useMaterialPurchases";
import { useRmcToMaterials } from "@/hooks/useRmc";
import { goTo } from "@/hooks/useWorkspacePlace";
import { describeError } from "@/lib/api";
import { CFT_PER_M3, mixTotals } from "@/lib/rmc/calc";
import type { MaterialLine, RmcCalc } from "@/lib/rmc/api";
import { convert } from "@/lib/rmc/units";
import { DatePick } from "../labour-simple/DatePick";
import { field, mono, num, todayYmd } from "../labour-simple/shared";
import type { How } from "./Answer";
import { Segmented } from "./Segmented";

type Line = { name: string; unit: string; quantity: number | null; existing: boolean; existingUnit: string };

const HOWS = [
    ["RMC", "Ready-mix"],
    ["SITE", "Mix on site"],
] as const;
const q = (v: number) => v.toLocaleString("en-IN", { maximumFractionDigits: 2 });

/** The lines for each way of getting the concrete, in our own units (before matching the project's units) */
const wanted = (c: RmcCalc, how: How) =>
    how === "RMC"
        ? mixTotals(c.pours, c.wastagePct).grades.map((g) => ({ name: `Ready-mix concrete ${g.mix}`, unit: "m³", quantity: g.orderM3 })) // one line per grade
        : [
            { name: "Cement", unit: "bags", quantity: c.cementBags },
            { name: "Sand", unit: "cft", quantity: Math.round(c.sandM3 * CFT_PER_M3 * 100) / 100 },
            { name: "Aggregate 20 mm", unit: "cft", quantity: Math.round(c.aggregateM3 * CFT_PER_M3 * 100) / 100 },
        ];

/** What is inside the popup (mounted only while it is open, so it starts fresh each time) */
function Body({ projectId, calc, startHow, onClose }: { projectId: string; calc: RmcCalc; startHow: How; onClose: () => void }) {
    const book = useMaterialPurchases(projectId);
    const add = useRmcToMaterials(projectId);
    const [how, setHow] = useState<How>(startHow);
    const [date, setDate] = useState(todayYmd());
    const [rates, setRates] = useState<Record<string, string>>({});
    const [added, setAdded] = useState<number | null>(null);

    const lines: Line[] = useMemo(() => {
        const known = book.data?.names ?? [];
        return wanted(calc, how).map((w) => {
            const match = known.find((k) => k.name.trim().toLowerCase() === w.name.toLowerCase());
            if (!match || !match.unit) return { ...w, existing: Boolean(match), existingUnit: "" };
            return { name: match.name, unit: match.unit, quantity: convert(w.quantity, w.unit, match.unit), existing: true, existingUnit: match.unit };
        });
    }, [book.data, calc, how]);

    const ready = lines.filter((l) => l.quantity !== null);
    const total = ready.reduce((s, l) => s + (l.quantity as number) * num(rates[l.name] ?? ""), 0);

    const send = () => {
        if (ready.length === 0) return;
        const body: MaterialLine[] = ready.map((l) => ({ name: l.name, unit: l.unit, quantity: l.quantity as number, rate: num(rates[l.name] ?? "") }));
        add.mutate({ calcId: calc.id, how, date, lines: body }, { onSuccess: () => setAdded(body.length) });
    };

    // After adding: a tick, and a way straight to the Materials tab
    if (added !== null) {
        return (
            <div className="px-5 pb-5 pt-8 text-center">
                <div className="mx-auto mb-3 flex h-14 w-14 animate-[rmcPop_380ms_cubic-bezier(0.34,1.56,0.64,1)] items-center justify-center rounded-full bg-[#E1F5EE] text-[#0F6E56] motion-reduce:animate-none">
                    <FiCheck aria-hidden className="h-7 w-7" />
                </div>
                <h2 className="text-lg font-semibold text-[#111111]">Added to Materials</h2>
                <p className="mt-1 text-sm text-[#666666]">
                    {added} item{added === 1 ? "" : "s"} under Concrete
                </p>
                <div className="mt-5 flex gap-2">
                    <button type="button" onClick={onClose} className={`${mono.secondary} h-11 flex-1 justify-center`}>
                        Done
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            onClose();
                            goTo({ projectId, section: "materials" });
                        }}
                        className={`${mono.primary} h-11 flex-1 justify-center`}
                    >
                        Open Materials
                    </button>
                </div>
                <style>{`@keyframes rmcPop { from { transform: scale(.6); opacity: 0 } to { transform: none; opacity: 1 } }`}</style>
            </div>
        );
    }

    return (
        <>
            <DialogHeader title="Add to Materials" subtitle={`${calc.title} · under Concrete`} onClose={onClose} locked={add.isPending} />
            <div className="px-4 pb-4 pt-3 sm:px-5">
                <Segmented value={how} options={HOWS} onChange={setHow} label="How you get the concrete" />

                <ul className="mt-2">
                    {lines.map((l) => (
                        <li key={l.name} className="grid grid-cols-[minmax(0,1fr)_110px] items-center gap-3 border-b border-[#EFEFED] py-3">
                            <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-[#111111]">{l.name}</p>
                                <p className="text-xs tabular-nums text-[#666666]">{l.quantity === null ? "—" : `${q(l.quantity)} ${l.unit}`}</p>
                                {l.quantity === null ? (
                                    <span className="mt-1 inline-block rounded-full bg-[#FCEBEB] px-2 py-0.5 text-[11px] text-[#A32D2D]">Counted in {l.existingUnit}: add it by hand</span>
                                ) : l.existing ? (
                                    <span className="mt-1 inline-block rounded-full bg-[#E6F1FB] px-2 py-0.5 text-[11px] text-[#185FA5]">Adds to your existing line</span>
                                ) : (
                                    <span className="mt-1 inline-block rounded-full bg-[#E1F5EE] px-2 py-0.5 text-[11px] text-[#0F6E56]">New line</span>
                                )}
                            </div>
                            {l.quantity !== null && (
                                <label className="relative block">
                                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-[#8C8C8C]">₹</span>
                                    <input
                                        type="number"
                                        inputMode="decimal"
                                        min="0"
                                        value={rates[l.name] ?? ""}
                                        onChange={(e) => setRates({ ...rates, [l.name]: e.target.value })}
                                        placeholder={`Rate / ${l.unit}`}
                                        className={`${field} pl-6 text-right`}
                                        aria-label={`Rate for ${l.name}, per ${l.unit} (optional)`}
                                    />
                                </label>
                            )}
                        </li>
                    ))}
                </ul>

                <div className="mt-3 flex items-center justify-between gap-3 text-sm text-[#666666]">
                    <span>Date</span>
                    <div className="w-44">
                        <DatePick value={date} onChange={setDate} label="Date" />
                    </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F7F7F5] px-3 py-2.5 text-sm">
                    <span className="text-[#666666]">Total</span>
                    <b className="font-semibold tabular-nums text-[#111111]">{total > 0 ? `₹${Math.round(total).toLocaleString("en-IN")}` : "Add rates to see the cost"}</b>
                </div>

                {book.isLoading && <p className="mt-2 text-xs text-[#666666]">Checking the materials already on this project…</p>}
                {add.error && (
                    <p role="alert" className="mt-2 text-sm text-[#B3261E]">
                        {describeError(add.error)}
                    </p>
                )}

                <div className="mt-4 flex gap-2">
                    <button type="button" onClick={onClose} disabled={add.isPending} className={`${mono.secondary} h-11 flex-1 justify-center`}>
                        Cancel
                    </button>
                    <button type="button" onClick={send} disabled={add.isPending || book.isLoading || ready.length === 0} className={`${mono.primary} h-11 flex-1 justify-center`}>
                        {add.isPending ? "Adding…" : `Add ${ready.length} item${ready.length === 1 ? "" : "s"}`}
                    </button>
                </div>
                {calc.addedToMaterialsAt && <p className="mt-2 text-center text-xs text-[#8C8C8C]">Already added once. Adding again adds the quantities again.</p>}
            </div>
        </>
    );
}

/**
 * Add to Materials, as a popup (the app's own dialog: Esc and a tap outside close it). It starts on the way chosen
 * on the page (ready-mix or mix on site) and can be switched inside. A material already on the project's list gets
 * the quantity added to it, turned into the unit it is counted in; anything new is its own line. Rates are optional.
 */
export function AddToMaterials({ open, onClose, projectId, calc, how }: { open: boolean; onClose: () => void; projectId: string; calc: RmcCalc | null; how: How }) {
    return (
        <ModalDialog open={open && Boolean(calc)} onClose={onClose} label="Add to Materials">
            {calc && <Body projectId={projectId} calc={calc} startHow={how} onClose={onClose} />}
        </ModalDialog>
    );
}