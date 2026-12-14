"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import { rmcApi, type MaterialLine, type RmcInput } from "@/lib/rmc/api";
import { rmcApi, type MaterialLine, type RmcInput } from "@/lib/rmc/mockApi";
import { purchasesKey } from "./useMaterialPurchases";
import { spendKey } from "@/lib/projects/hub";

export const rmcKey = (projectId: string) => ["rmc", projectId] as const;

export const useRmc = (projectId: string) => useQuery({ queryKey: rmcKey(projectId), queryFn: () => rmcApi.list(projectId), staleTime: 30_000 });

/** Save a calculation: new when there is no id yet, otherwise a change */
export function useSaveRmc(projectId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ calcId, input }: { calcId: string | null; input: RmcInput }) => (calcId ? rmcApi.update(projectId, calcId, input) : rmcApi.create(projectId, input)),
        onSuccess: () => qc.invalidateQueries({ queryKey: rmcKey(projectId) }),
    });
}

export function useArchiveRmc(projectId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ calcId, archive }: { calcId: string; archive: boolean }) => rmcApi.archive(projectId, calcId, archive),
        onSuccess: () => qc.invalidateQueries({ queryKey: rmcKey(projectId) }),
    });
}

export function useRemoveRmc(projectId: string) {
    const qc = useQueryClient();
    return useMutation({ mutationFn: (calcId: string) => rmcApi.remove(projectId, calcId), onSuccess: () => qc.invalidateQueries({ queryKey: rmcKey(projectId) }) });
}

/** Add to Materials: refreshes the Materials tab and the Overview's spending too */
export function useRmcToMaterials(projectId: string) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ calcId, how, date, lines }: { calcId: string; how: "RMC" | "SITE"; date: string; lines: MaterialLine[] }) => rmcApi.toMaterials(projectId, calcId, { how, date, lines }),
        onSuccess: () =>
            Promise.all([
                qc.invalidateQueries({ queryKey: rmcKey(projectId) }),
                qc.invalidateQueries({ queryKey: purchasesKey(projectId) }),
                qc.invalidateQueries({ queryKey: spendKey(projectId) }),
                qc.invalidateQueries({ queryKey: ["projects"] }),
            ]),
    });
}