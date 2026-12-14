"use client";

import { useState } from "react";
import { FiPlus } from "react-icons/fi";
import { useArchiveRmc, useRmc } from "@/hooks/useRmc";
import { describeError } from "@/lib/api";
import type { RmcCalc } from "@/lib/rmc/api";
import { SectionError, SectionSkeleton } from "../ui";
import { mono } from "./labour-simple/shared";
import { ArchivedRmc } from "./rmc/ArchivedRmc";
import { RmcEditor } from "./rmc/RmcEditor";
import { RmcList } from "./rmc/RmcList";

/**
 * The RMC tab: the project's saved concrete calculations, and New calculation. Opening one (or starting one) shows
 * the calculator in place of the list.
 */
export default function RmcSection({ projectId }: { projectId: string }) {
    const book = useRmc(projectId);
    const archive = useArchiveRmc(projectId);
    const [open, setOpen] = useState<RmcCalc | "new" | null>(null);

    if (open) return <RmcEditor key={open === "new" ? "new" : open.id} projectId={projectId} calc={open === "new" ? null : open} onClose={() => setOpen(null)} />;
    if (book.isLoading) return <SectionSkeleton />;
    if (book.error) return <SectionError error={book.error} onRetry={() => void book.refetch()} />;
    const items = book.data?.items ?? [];

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#666666]">
                    <b className="font-semibold text-[#111111]">{items.length}</b> {items.length === 1 ? "calculation" : "calculations"}
                </p>
                <button type="button" onClick={() => setOpen("new")} className={mono.primary}>
                    <FiPlus aria-hidden /> New calculation
                </button>
            </div>

            {items.length === 0 ? (
                <div className="rounded-[22px] border border-dashed border-[#DADAD7] px-6 py-10 text-center">
                    <p className="font-semibold text-[#111111]">Work out your first pour</p>
                    <p className="mx-auto mt-1 max-w-sm text-sm text-[#666666]">Type the sizes and the grade to see the concrete to order, or the cement, sand and aggregate to mix on site.</p>
                </div>
            ) : (
                <RmcList items={items} onOpen={setOpen} onArchive={(c) => archive.mutate({ calcId: c.id, archive: true })} busyId={archive.isPending ? (archive.variables?.calcId ?? null) : null} />
            )}
            {archive.error && <p role="alert" className="text-sm text-[#B3261E]">{describeError(archive.error)}</p>}

            <ArchivedRmc projectId={projectId} items={book.data?.archived ?? []} />
        </div>
    );
}