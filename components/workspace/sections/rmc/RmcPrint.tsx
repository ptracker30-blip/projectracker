"use client";

import { PrintArea } from "@/components/utilites/PrintArea";
import { useProjectHub } from "@/hooks/useProjectHub";
import { CFT_PER_M3, mixTotals, gradeLabel, ratioSpaced } from "@/lib/rmc/calc";
import type { RmcCalc } from "@/lib/rmc/api";
import { longDay, todayYmd } from "../labour-simple/shared";

const th = "border-b-2 border-black py-2 pr-3 text-left font-semibold";
const td = "border-b border-stone-300 py-1.5 pr-3 align-top tabular-nums";
const n = (v: number, d = 2) => v.toLocaleString("en-IN", { maximumFractionDigits: d });

/** The paper copy: the project, the pours with their grades and volumes, the ready-mix order per grade, and the site mix */
export function RmcPrint({ projectId, calc, onDone }: { projectId: string; calc: RmcCalc; onDone: () => void }) {
    const project = useProjectHub(projectId).data?.project;
    const today = todayYmd();
    const grades = mixTotals(calc.pours, calc.wastagePct).grades;
    return (
        <PrintArea id="rmc-print" title={`${calc.title} concrete ${longDay(today)}`} onDone={onDone}>
            <style>{`@page { @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; color: #555; } }`}</style>
            <div className="flex items-end justify-between border-b-2 border-black pb-3">
                <div>
                    <p className="text-xl font-bold">Concrete: {calc.title}</p>
                    <p className="mt-0.5 text-sm">
                        {project?.number && <span className="font-mono">{project.number} · </span>}
                        {project?.title ?? ""}
                        {project?.firmName ? ` · ${project.firmName}` : ""}
                    </p>
                </div>
                <p className="text-sm">Printed {longDay(today)}</p>
            </div>

            <p className="mt-4 text-sm">Wastage {calc.wastagePct}% · each pour has its own grade (mix is cement : sand : aggregate)</p>

            <table className="mt-3 w-full border-collapse text-sm">
                <thead>
                    <tr>
                        <th className={th}>Pour</th>
                        <th className={th}>Grade</th>
                        <th className={`${th} text-right`}>Length (m)</th>
                        <th className={`${th} text-right`}>Width (m)</th>
                        <th className={`${th} text-right`}>Depth (m)</th>
                        <th className={`${th} text-right`}>No.</th>
                        <th className={`${th} pr-0 text-right`}>m³</th>
                    </tr>
                </thead>
                <tbody>
                    {calc.pours.map((p, i) => (
                        <tr key={p.id ?? i}>
                            <td className={td}>{p.name}</td>
                            <td className={td}>
                                {gradeLabel(p.grade)} <span className="text-stone-500">({ratioSpaced(p.ratio)})</span>
                            </td>
                            <td className={`${td} text-right`}>{n(p.lengthM, 3)}</td>
                            <td className={`${td} text-right`}>{n(p.widthM, 3)}</td>
                            <td className={`${td} text-right`}>{n(p.depthM, 3)}</td>
                            <td className={`${td} text-right`}>{p.count}</td>
                            <td className={`${td} pr-0 text-right`}>{n(p.volumeM3 ?? 0, 3)}</td>
                        </tr>
                    ))}
                </tbody>
                <tfoot>
                    <tr className="font-bold">
                        <td className="border-t-2 border-black py-2" colSpan={6}>Volume poured</td>
                        <td className="border-t-2 border-black py-2 text-right">{n(calc.volumeM3, 3)} m³</td>
                    </tr>
                </tfoot>
            </table>

            <div className="mt-6 grid grid-cols-2 gap-6 text-sm">
                <div>
                    <p className="font-semibold">Ready-mix to order (with {calc.wastagePct}% wastage)</p>
                    {grades.map((g) => (
                        <p key={g.mix} className="mt-1">
                            {/^M\d/.test(g.mix) ? g.mix : `Custom ${g.mix}`}: {n(g.orderM3)} m³ · {g.mixers} transit mixer{g.mixers === 1 ? "" : "s"}
                        </p>
                    ))}
                    <p className="mt-1 font-semibold">Total: {n(calc.orderM3)} m³</p>
                </div>
                <div>
                    <p className="font-semibold">Or mix on site</p>
                    <p className="mt-1">Cement: {n(calc.cementBags, 0)} bags of 50 kg</p>
                    <p>Sand: {n(calc.sandM3)} m³ ({n(calc.sandM3 * CFT_PER_M3, 0)} cft)</p>
                    <p>Aggregate 20 mm: {n(calc.aggregateM3)} m³ ({n(calc.aggregateM3 * CFT_PER_M3, 0)} cft)</p>
                    <p>Water: {n(calc.waterL, 0)} litres</p>
                </div>
            </div>
            {calc.note && <p className="mt-4 text-sm">Note: {calc.note}</p>}
        </PrintArea>
    );
}