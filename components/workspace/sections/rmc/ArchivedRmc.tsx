"use client";

import { useState } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import { ConfirmDeleteDialog } from "@/components/utilites/Confirmdeletedialog";
import { useArchiveRmc, useRemoveRmc } from "@/hooks/useRmc";
import { describeError } from "@/lib/api";
import { gradeLabel } from "@/lib/rmc/calc";
import type { RmcCalc } from "@/lib/rmc/api";
import { mono } from "../labour-simple/shared";

/** Archived calculations, folded away: bring one back, or delete it for good */
export function ArchivedRmc({ projectId, items }: { projectId: string; items: RmcCalc[] }) {
    const [open, setOpen] = useState(false);
    const [asking, setAsking] = useState<RmcCalc | null>(null);
    const restore = useArchiveRmc(projectId);
    const remove = useRemoveRmc(projectId);
    if (items.length === 0) return null;

    return (
        <div>
            <button type="button" onClick={() => setOpen(!open)} className={`${mono.quiet} -ml-2`} aria-expanded={open}>
                Archived ({items.length}) {open ? <FiChevronUp aria-hidden /> : <FiChevronDown aria-hidden />}
            </button>
            {open && (
                <ul className={`${mono.card} mt-2 divide-y divide-[#EFEFED]`}>
                    {items.map((c) => (
                        <li key={c.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                            <span className="min-w-0 flex-1 text-[#666666]">
                                <span className="font-medium text-[#333333]">{c.title}</span> · {gradeLabel(c.grade)} · {c.orderM3} m³
                            </span>
                            <button type="button" onClick={() => restore.mutate({ calcId: c.id, archive: false })} disabled={restore.isPending} className={mono.secondary}>
                                Restore
                            </button>
                            <button type="button" onClick={() => setAsking(c)} className={`${mono.quiet} text-[#B3261E]`}>
                                Delete
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            {restore.error && <p role="alert" className="mt-2 text-sm text-[#B3261E]">{describeError(restore.error)}</p>}
            <ConfirmDeleteDialog
                open={asking !== null}
                onClose={() => {
                    setAsking(null);
                    remove.reset();
                }}
                title="Delete for good?"
                itemName={asking ? asking.title : ""}
                description="The calculation and its pours are removed and cannot be brought back. Materials already added stay on the Materials tab."
                pending={remove.isPending}
                error={remove.error ? describeError(remove.error) : null}
                onConfirm={() => {
                    if (asking) remove.mutate(asking.id, { onSuccess: () => setAsking(null) });
                }}
            />
        </div>
    );
}