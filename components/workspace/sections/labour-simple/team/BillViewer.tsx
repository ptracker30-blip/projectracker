"use client";

import { useEffect, useState } from "react";
import { FiDownload, FiExternalLink, FiPaperclip, FiRefreshCw, FiTrash2, FiZoomIn, FiZoomOut } from "react-icons/fi";
import { DialogHeader, ModalDialog } from "@/components/utilites/ModalDialog";
import { useSaveBill } from "@/hooks/useLabourSimple";
import { describeError } from "@/lib/api";
import type { Bill } from "@/lib/labour/simple";
import { DatePick } from "../DatePick";
import { field, label, money, mono, num } from "../shared";
import { periodText } from "./statementRows";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
type Picked = { file: File; url: string; kind: "image" | "pdf" };

/** The paper itself, big: a photo (tap Zoom to see it at full size) or a PDF in the browser's own viewer */
function Paper({ url, kind, zoom }: { url: string; kind: "image" | "pdf"; zoom: boolean }) {
    if (kind === "pdf") return <iframe src={url} title="Bill" className="h-[60vh] w-full bg-white" />;
    return (
        <div className={`flex h-[60vh] w-full ${zoom ? "items-start justify-start overflow-auto" : "items-center justify-center overflow-hidden"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the bill lives on Cloudinary or is a file just picked */}
            <img src={url} alt="Bill" className={zoom ? "max-w-none" : "max-h-full max-w-full object-contain"} />
        </div>
    );
}

/** What is inside the popup (mounted only while it is open, so it starts fresh each time) */
function Body({ projectId, name, bill, onClose }: { projectId: string; name: string; bill: Bill; onClose: () => void }) {
    const save = useSaveBill(projectId);
    const [from, setFrom] = useState(bill.from);
    const [to, setTo] = useState(bill.to);
    const [amount, setAmount] = useState(String(bill.amount));
    const [picked, setPicked] = useState<Picked | null>(null);
    const [removing, setRemoving] = useState(false);
    const [zoom, setZoom] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);

    // A file picked to replace the bill is shown from the phone or computer; let it go when it is no longer needed
    useEffect(() => () => (picked ? URL.revokeObjectURL(picked.url) : undefined), [picked]);

    const pick = (file: File | undefined) => {
        if (!file) return;
        setPicked({ file, url: URL.createObjectURL(file), kind: file.type === "application/pdf" ? "pdf" : "image" });
        setRemoving(false);
        setZoom(false);
    };

    const shown = picked ? { url: picked.url, kind: picked.kind } : !removing && bill.fileUrl ? { url: bill.fileUrl, kind: bill.fileKind ?? "image" } : null;
    const changed = from !== bill.from || to !== bill.to || num(amount) !== bill.amount || Boolean(picked) || removing;

    const submit = () => {
        if (!(num(amount) > 0)) return setProblem("Type the bill amount.");
        if (from > to) return setProblem("The From date must be on or before the To date.");
        setProblem(null);
        save.mutate(
            { id: bill.id, body: { name, from, to, amount: num(amount), note: bill.note }, file: picked?.file ?? null, removeFile: removing },
            { onSuccess: onClose }
        );
    };

    return (
        <>
            <DialogHeader title={`Bill · ${periodText(bill.from, bill.to)}`} subtitle={`${name} · ${money(bill.amount)}`} onClose={onClose} locked={save.isPending} />

            {/* The paper */}
            <div className="relative bg-[#2B2B2B]">
                {shown ? (
                    <Paper url={shown.url} kind={shown.kind} zoom={zoom} />
                ) : (
                    <div className="flex h-56 flex-col items-center justify-center gap-2 text-sm text-[#BDBDBA]">
                        <FiPaperclip aria-hidden className="h-6 w-6" />
                        {removing ? "The bill will be removed when you save." : "No bill attached yet."}
                    </div>
                )}
                {shown && (
                    <div className="absolute bottom-3 right-3 flex gap-1.5">
                        {shown.kind === "image" && (
                            <button type="button" onClick={() => setZoom(!zoom)} className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/90 px-2.5 text-xs font-medium text-[#111111] hover:bg-white">
                                {zoom ? <FiZoomOut aria-hidden /> : <FiZoomIn aria-hidden />} {zoom ? "Fit" : "Zoom"}
                            </button>
                        )}
                        <a href={shown.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1 rounded-lg bg-white/90 px-2.5 text-xs font-medium text-[#111111] hover:bg-white">
                            <FiExternalLink aria-hidden /> Full size
                        </a>
                        <a href={shown.url} download className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/90 text-[#111111] hover:bg-white" aria-label="Download the bill">
                            <FiDownload aria-hidden />
                        </a>
                    </div>
                )}
            </div>

            <div className="space-y-4 px-4 py-4 sm:px-5">
                {/* Change the paper */}
                <div className="flex flex-wrap gap-2">
                    <label className={`${mono.secondary} cursor-pointer`}>
                        <FiRefreshCw aria-hidden /> {bill.fileUrl || picked ? "Replace bill" : "Attach bill"}
                        <input type="file" accept={ACCEPT} className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
                    </label>
                    {picked && <span className="self-center text-xs text-[#666666]">New: {picked.file.name}</span>}
                    {(bill.fileUrl || picked) && !removing && (
                        <button
                            type="button"
                            onClick={() => {
                                setPicked(null);
                                setRemoving(Boolean(bill.fileUrl));
                            }}
                            className={`${mono.secondary} text-[#B3261E]`}
                        >
                            <FiTrash2 aria-hidden /> {picked && !bill.fileUrl ? "Don't attach" : "Remove bill"}
                        </button>
                    )}
                    {removing && (
                        <button type="button" onClick={() => setRemoving(false)} className={mono.quiet}>
                            Keep the bill
                        </button>
                    )}
                </div>

                {/* Fix the bill itself */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div>
                        <p className={label}>From</p>
                        <DatePick value={from} onChange={setFrom} label="From" />
                    </div>
                    <div>
                        <p className={label}>To</p>
                        <DatePick value={to} onChange={setTo} label="To" />
                    </div>
                    <label className="col-span-2 flex flex-col sm:col-span-1">
                        <span className={label}>Amount</span>
                        <input type="number" inputMode="decimal" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} className={`${field} tabular-nums`} />
                    </label>
                </div>

                {(problem || save.error) && (
                    <p role="alert" className="text-sm text-[#B3261E]">
                        {problem ?? describeError(save.error)}
                    </p>
                )}

                <div className="flex gap-2">
                    <button type="button" onClick={onClose} disabled={save.isPending} className={`${mono.secondary} h-11 flex-1 justify-center`}>
                        Cancel
                    </button>
                    <button type="button" onClick={submit} disabled={save.isPending || !changed} className={`${mono.primary} h-11 flex-1 justify-center`}>
                        {save.isPending ? "Saving…" : "Save changes"}
                    </button>
                </div>
            </div>
        </>
    );
}

/**
 * A bill in a popup: the paper (photo or PDF) shown big, with Replace, Remove, Full size and Download; and the bill's
 * From, To and Amount to fix. Save changes saves it all at once. Opened from "View bill" or "Attach bill" on a bill.
 */
export function BillViewer({ projectId, name, bill, onClose }: { projectId: string; name: string; bill: Bill | null; onClose: () => void }) {
    return (
        <ModalDialog open={bill !== null} onClose={onClose} label="Bill" size="lg">
            {bill && <Body projectId={projectId} name={name} bill={bill} onClose={onClose} />}
        </ModalDialog>
    );
}