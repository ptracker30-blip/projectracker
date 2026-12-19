"use client";

import { PrintArea } from "@/components/utilites/PrintArea";
import { useProjectHub } from "@/hooks/useProjectHub";
import type { Purchase } from "@/lib/inventory/purchases";
import { longDay, todayYmd } from "../labour-simple/shared";
import { money, qtyText } from "./purchaseFormat";

const th = "border-b-2 border-black py-2 pr-3 text-left font-semibold";
const td = "border-b border-stone-300 py-1.5 pr-3 align-top tabular-nums";

/**
 * The paper copy of one material's deliveries: what was ordered, every delivery oldest first (date, quantity, rate,
 * amount, note), then how much has arrived, what is still to come, and what has been spent. Archived deliveries are
 * left out, as they are counted nowhere.
 */
export function DeliveriesPrint({ projectId, purchase: p, onDone }: { projectId: string; purchase: Purchase; onDone: () => void }) {
    const project = useProjectHub(projectId).data?.project;
    const today = todayYmd();
    const rows = [...p.deliveries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const unit = p.unit ? ` ${p.unit}` : "";
    const hasNotes = rows.some((d) => d.note);
    const left = p.state === "extra" ? `${qtyText(p.extra)}${unit} extra` : p.state === "all" ? "All here" : `${qtyText(p.toCome)}${unit}`;

    return (
        <PrintArea id="deliveries-print" title={`${p.name} deliveries ${longDay(today)}`} onDone={onDone}>
            <style>{`@page { @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; color: #555; } }`}</style>
            <div className="flex items-end justify-between border-b-2 border-black pb-3">
                <div>
                    <p className="text-xl font-bold">Deliveries: {p.name}</p>
                    <p className="mt-0.5 text-sm">
                        {project?.number && <span className="font-mono">{project.number} · </span>}
                        {project?.title ?? ""}
                        {project?.firmName ? ` · ${project.firmName}` : ""}
                    </p>
                </div>
                <p className="text-sm">Printed {longDay(today)}</p>
            </div>

            <p className="mt-4 text-sm">
                Ordered <b>{qtyText(p.quantity)}{unit}</b> at {money(p.rate)}
                {p.unit ? ` per ${p.unit}` : ""} = {money(p.amount)}
                {p.section ? ` · ${p.section}` : ""}
            </p>

            <table className="mt-3 w-full border-collapse text-sm">
                <thead>
                    <tr>
                        <th className={th}>Date</th>
                        <th className={`${th} text-right`}>Qty{unit ? ` (${p.unit})` : ""}</th>
                        <th className={`${th} text-right`}>Rate</th>
                        <th className={`${th} ${hasNotes ? "" : "pr-0"} text-right`}>Amount</th>
                        {hasNotes && <th className={`${th} pr-0`}>Note</th>}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((d) => (
                        <tr key={d.id} style={{ breakInside: "avoid" }}>
                            <td className={`${td} whitespace-nowrap`}>{longDay(d.date)}</td>
                            <td className={`${td} text-right`}>{qtyText(d.quantity)}</td>
                            <td className={`${td} text-right`}>{d.ratePending ? "Not set" : money(d.rate)}</td>
                            <td className={`${td} ${hasNotes ? "" : "pr-0"} text-right`}>{d.ratePending ? "—" : money(d.amount)}</td>
                            {hasNotes && <td className={`${td} pr-0`}>{d.note}</td>}
                        </tr>
                    ))}
                    {rows.length === 0 && (
                        <tr>
                            <td className={td} colSpan={hasNotes ? 5 : 4}>
                                No deliveries yet.
                            </td>
                        </tr>
                    )}
                </tbody>
                <tfoot>
                    <tr className="font-bold">
                        <td className="border-t-2 border-black py-2">Arrived</td>
                        <td className="border-t-2 border-black py-2 pr-3 text-right">{qtyText(p.arrived)}</td>
                        <td className="border-t-2 border-black py-2 pr-3" />
                        <td className={`border-t-2 border-black py-2 text-right ${hasNotes ? "pr-3" : ""}`}>{money(p.spent)}</td>
                        {hasNotes && <td className="border-t-2 border-black py-2" />}
                    </tr>
                </tfoot>
            </table>

            <p className="mt-3 text-sm">
                Still to come: <b>{left}</b>
            </p>

            <div className="mt-16 flex justify-between text-sm">
                <p className="w-48 border-t border-black pt-1 text-center">Received by</p>
                <p className="w-48 border-t border-black pt-1 text-center">Checked by</p>
            </div>
        </PrintArea>
    );
}