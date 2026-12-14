import { request } from "@/lib/api";
import type { Grade, Ratio } from "./calc";

export interface RmcPour {
    id?: string;
    name: string;
    lengthM: number;
    widthM: number;
    depthM: number;
    count: number;
    grade: Grade;
    ratio: Ratio; // cement, sand, aggregate (the grade's own, or the typed one for CUSTOM)
    volumeM3?: number;
}

/** A saved calculation, with the figures the server worked out */
export interface RmcCalc {
    id: string;
    title: string;
    wastagePct: number;
    volumeM3: number;
    orderM3: number;
    cementBags: number;
    sandM3: number;
    aggregateM3: number;
    waterL: number;
    addedAs: "RMC" | "SITE" | null;
    addedToMaterialsAt: string | null;
    note: string;
    archived: boolean;
    addedBy: string;
    createdAt: string;
    updatedAt: string;
    pours: RmcPour[];
}

export interface RmcBook {
    items: RmcCalc[];
    archived: RmcCalc[];
}

/** What is sent when saving */
export interface RmcInput {
    title: string;
    wastagePct: number;
    note: string;
    pours: RmcPour[];
}

export interface MaterialLine {
    name: string;
    unit: string;
    quantity: number;
    rate: number;
}

const json = (body: unknown) => JSON.stringify(body);

export const rmcApi = {
    list: (projectId: string) => request<RmcBook>(`/projects/${projectId}/rmc`),
    create: (projectId: string, input: RmcInput) => request<{ calc: RmcCalc }>(`/projects/${projectId}/rmc`, { method: "POST", body: json(input) }),
    update: (projectId: string, calcId: string, input: RmcInput) => request<{ calc: RmcCalc }>(`/projects/${projectId}/rmc/${calcId}`, { method: "PUT", body: json(input) }),
    archive: (projectId: string, calcId: string, archive: boolean) => request<{ ok: true }>(`/projects/${projectId}/rmc/${calcId}/${archive ? "archive" : "restore"}`, { method: "POST" }),
    remove: (projectId: string, calcId: string) => request<{ ok: true }>(`/projects/${projectId}/rmc/${calcId}`, { method: "DELETE" }),
    toMaterials: (projectId: string, calcId: string, body: { how: "RMC" | "SITE"; date: string; lines: MaterialLine[] }) =>
        request<{ added: { name: string; quantity: number; unit: string; addedToExisting: boolean }[] }>(`/projects/${projectId}/rmc/${calcId}/materials`, { method: "POST", body: json(body) }),
};