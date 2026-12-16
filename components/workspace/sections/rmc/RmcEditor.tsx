"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FiArrowLeft, FiPackage, FiPrinter } from "react-icons/fi";
import { useSaveRmc } from "@/hooks/useRmc";
import { describeError } from "@/lib/api";
import { mixTotals } from "@/lib/rmc/calc";
import type { RmcCalc } from "@/lib/rmc/api";
import { mono, num } from "../labour-simple/shared";
import { AddToMaterials } from "./AddToMaterials";
import { Answer, type How } from "./Answer";
import { MoreOptions } from "./MoreOptions";
import { PourList } from "./PourList";
import { useFillHeight } from "./useFillHeight";
import { RmcPrint } from "./RmcPrint";
import { blankDraft, draftOf, inputOf, pourOf, problemOf, rememberUnit, savedUnit, switchUnit, type Draft, type Unit } from "./draft";
import { Segmented } from "./Segmented";

const UNITS = [
    ["m", "Metres"],
    ["ft", "Feet"],
] as const;

/**
 * One calculation, kept simple: the answer big at the top (ready-mix or mix on site), the pours as a list (each with
 * its own grade), wastage and a note folded away, and one main button. It saves by itself a moment after typing
 * stops, once every pour has a name and a size.
 */
export function RmcEditor({ projectId, calc, onClose }: { projectId: string; calc: RmcCalc | null; onClose: () => void }) {
    const [draft, setDraft] = useState<Draft>(() => (calc ? draftOf(calc, savedUnit()) : blankDraft(savedUnit())));
    const [saved, setSaved] = useState<RmcCalc | null>(calc);
    const [savedAs, setSavedAs] = useState(() => (calc ? JSON.stringify(inputOf(draftOf(calc, savedUnit()))) : ""));
    const [how, setHow] = useState<How>(calc?.addedAs ?? "RMC");
    const [panel, setPanel] = useState<"materials" | "print" | null>(null);
    const [asked, setAsked] = useState<string | null>(null); // a problem shown after pressing a button
    const save = useSaveRmc(projectId);
    const savedId = useRef<string | null>(calc?.id ?? null);
    const [fillRef, fillHeight] = useFillHeight();

    const set = (part: Partial<Draft>) => {
        setDraft((d) => ({ ...d, ...part }));
        setAsked(null);
    };
    const updatePours = useCallback((change: (pours: Draft["pours"]) => Draft["pours"]) => {
        setDraft((d) => ({ ...d, pours: change(d.pours) }));
        setAsked(null);
    }, []);
    const totals = useMemo(() => mixTotals(draft.pours.map((p) => pourOf(p, draft.unit)), num(draft.wastagePct)), [draft]);
    const changeUnit = (unit: Unit) => {
        rememberUnit(unit);
        setDraft((d) => switchUnit(d, unit));
    };
    const input = useMemo(() => inputOf(draft), [draft]);
    const json = JSON.stringify(input);
    const changed = json !== savedAs;
    const problem = problemOf(draft);

    const run = (then: (c: RmcCalc) => void = () => { }) =>
        save.mutate(
            { calcId: savedId.current, input },
            {
                onSuccess: ({ calc: c }) => {
                    savedId.current = c.id;
                    setSaved(c);
                    setSavedAs(json);
                    then(c);
                },
            }
        );

    // Save by itself a moment after typing stops (one save at a time)
    useEffect(() => {
        if (!changed || problem || save.isPending) return;
        const t = setTimeout(() => run(), 900);
        return () => clearTimeout(t);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [json, problem, save.isPending]);

    /** Add to Materials and Print use the saved copy: save first when something changed */
    const open = (next: "materials" | "print") => {
        if (problem) {
            setAsked(problem);
            return;
        }
        if (saved && !changed) setPanel(next);
        else if (!save.isPending) run(() => setPanel(next));
    };

    const status = save.isPending ? "Saving…" : save.error ? "" : saved && !changed ? "Saved" : "";

    return (
        <div className="space-y-5">
            <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} className={mono.icon} aria-label="Back to all calculations">
                    <FiArrowLeft aria-hidden />
                </button>
                <input
                    value={draft.title}
                    onChange={(e) => set({ title: e.target.value })}
                    placeholder="Name, e.g. Ground floor roof"
                    className="h-12 min-w-0 flex-1 rounded-xl border border-[#DADAD7] bg-white px-4 text-lg font-semibold text-[#111111] shadow-[0_1px_2px_rgba(17,17,17,0.04)] placeholder:font-normal placeholder:text-[#8C8C8C] hover:border-[#8C8C8C] focus:border-[#111111] focus:outline-none focus:ring-2 focus:ring-[#111111]/10 sm:max-w-md"
                    aria-label="Name of this calculation"
                />
                <span className="shrink-0 rounded-full bg-[#F1F1EF] px-2.5 py-0.5 text-xs text-[#666666] empty:hidden" aria-live="polite">
                    {status}
                </span>
            </div>

            {/*
        Phone: one column, the answer on top, the page scrolls as usual.
        Medium and big screens: the page stays still; only the pours (left) scroll. The answer and the button (right)
        stay in view, scrolling on their own only if the window is very short.
      */}
            <div ref={fillRef} style={fillHeight ? { height: fillHeight } : undefined} className="grid gap-5 md:grid-cols-[minmax(0,1fr)_340px] md:grid-rows-[minmax(0,1fr)] md:gap-6 lg:grid-cols-[minmax(0,1fr)_400px]">
                <div className="space-y-3 md:order-2 md:min-h-0 md:overflow-y-auto md:pb-2 md:scrollbar-none md:[&::-webkit-scrollbar]:hidden">
                    <Answer totals={totals} how={how} onHow={setHow} />

                    {(asked || save.error) && (
                        <p role="alert" className="text-center text-sm text-[#B3261E]">
                            {asked ?? describeError(save.error)}
                        </p>
                    )}

                    <div className="flex gap-2">
                        <button type="button" onClick={() => open("materials")} disabled={save.isPending && !saved} className={`${mono.primary} h-12 flex-1 justify-center`}>
                            <FiPackage aria-hidden /> Add to Materials
                        </button>
                        <button type="button" onClick={() => open("print")} className={`${mono.secondary} h-12 w-12 justify-center px-0`} aria-label="Print">
                            <FiPrinter aria-hidden />
                        </button>
                    </div>
                    <p className="text-center text-xs text-[#8C8C8C]">
                        {saved?.addedToMaterialsAt ? `In Materials (${saved.addedAs === "RMC" ? "ready-mix" : "site mix"}) · saves by itself as you type` : "Saves by itself as you type."}
                    </p>

                </div>

                <div className="space-y-5 md:order-1 md:-mr-2 md:min-h-0 md:overflow-y-auto md:overscroll-contain md:scroll-smooth md:pb-8 md:pr-2 md:[scrollbar-color:#D3D3D0_transparent] md:scrollbar-thin">
                    <section>
                        <div className="mb-2 flex items-center justify-between gap-3 px-1">
                            <h3 className="text-xs font-medium uppercase tracking-wide text-[#8C8C8C]">Pours</h3>
                            <Segmented value={draft.unit} options={UNITS} onChange={changeUnit} label="Unit for sizes" />
                        </div>
                        <PourList pours={draft.pours} unit={draft.unit} update={updatePours} />
                    </section>
                    <section>
                        <h3 className="mb-2 px-1 text-xs font-medium uppercase tracking-wide text-[#8C8C8C]">More options</h3>
                        <MoreOptions wastage={draft.wastagePct} note={draft.note} onWastage={(wastagePct) => set({ wastagePct })} onNote={(note) => set({ note })} />
                    </section>
                </div>
            </div>

            <AddToMaterials open={panel === "materials"} onClose={() => setPanel(null)} projectId={projectId} calc={saved} how={how} />
            {panel === "print" && saved && <RmcPrint projectId={projectId} calc={saved} onDone={() => setPanel(null)} />}
        </div>
    );
}