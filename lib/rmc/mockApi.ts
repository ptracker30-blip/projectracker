/*
 * DUMMY DATA, for trying the RMC tab without the backend.
 * It works like the real rmcApi (same functions, same answers) but keeps everything in the browser's memory:
 * a page refresh brings back the sample calculations below. Nothing is saved to the database.
 *
 * To switch it on:  in hooks/useRmc.ts change  "@/lib/rmc/api"  to  "@/lib/rmc/mockApi"
 * To switch it off: change it back, then delete this file.
 */
import { mixTotals, pourVolume, ratioFor } from "./calc";
import type { MaterialLine, RmcBook, RmcCalc, RmcInput } from "./api";

export type { MaterialLine, RmcBook, RmcCalc, RmcInput } from "./api";

const wait = <T>(value: T, ms = 350) => new Promise<T>((done) => setTimeout(() => done(structuredClone(value)), ms));
let seq = 100;
const id = () => `mock${seq++}`;

/** A calculation with its figures worked out, the same way the server does it */
function build(input: RmcInput, base?: Partial<RmcCalc>): RmcCalc {
    const pours = input.pours.map((p) => ({ ...p, ratio: ratioFor(p.grade, p.ratio) }));
    const t = mixTotals(pours, input.wastagePct);
    const now = new Date().toISOString();
    return {
        id: base?.id ?? id(),
        title: input.title,
        wastagePct: input.wastagePct,
        volumeM3: t.volumeM3,
        orderM3: t.orderM3,
        cementBags: t.cementBags,
        sandM3: t.sandM3,
        aggregateM3: t.aggregateM3,
        waterL: t.waterL,
        addedAs: base?.addedAs ?? null,
        addedToMaterialsAt: base?.addedToMaterialsAt ?? null,
        note: input.note,
        archived: base?.archived ?? false,
        addedBy: "Abhishek",
        createdAt: base?.createdAt ?? now,
        updatedAt: now,
        pours: pours.map((p) => ({ ...p, id: id(), volumeM3: pourVolume(p) })),
    };
}

const M20: [number, number, number] = [1, 1.5, 3];
const M25: [number, number, number] = [1, 1, 2];

/** The sample calculations shown at first */
let calcs: RmcCalc[] = [
    build(
        {
            title: "Ground floor roof",
            wastagePct: 5,
            note: "Pour planned for Saturday morning",
            pours: [
                { name: "Roof slab", lengthM: 9, widthM: 7.2, depthM: 0.125, count: 1, grade: "M20", ratio: M20 },
                { name: "Beams B1", lengthM: 4.5, widthM: 0.23, depthM: 0.45, count: 4, grade: "M25", ratio: M25 },
            ],
        },
        { addedAs: "RMC", addedToMaterialsAt: "2026-12-10T10:00:00.000Z", createdAt: "2026-12-10T09:30:00.000Z" }
    ),
    build(
        {
            title: "Foundation",
            wastagePct: 3,
            note: "",
            pours: [
                { name: "PCC under footings", lengthM: 1.8, widthM: 1.8, depthM: 0.1, count: 6, grade: "M10", ratio: [1, 3, 6] },
                { name: "Footings F1", lengthM: 1.5, widthM: 1.5, depthM: 0.45, count: 6, grade: "M25", ratio: M25 },
                { name: "Columns C1", lengthM: 0.23, widthM: 0.45, depthM: 3, count: 6, grade: "M25", ratio: M25 },
            ],
        },
        { createdAt: "2026-12-06T08:00:00.000Z" }
    ),
    build(
        {
            title: "Boundary wall coping",
            wastagePct: 5,
            note: "",
            pours: [{ name: "Coping", lengthM: 60, widthM: 0.23, depthM: 0.075, count: 1, grade: "CUSTOM", ratio: [1, 2, 4] }],
        },
        { archived: true, createdAt: "2026-12-01T08:00:00.000Z" }
    ),
];

const find = (calcId: string) => {
    const c = calcs.find((x) => x.id === calcId);
    if (!c) throw new Error("That calculation isn't in this project.");
    return c;
};

export const rmcApi = {
    list: (_projectId: string): Promise<RmcBook> =>
        wait({ items: calcs.filter((c) => !c.archived), archived: calcs.filter((c) => c.archived) }),

    create: (_projectId: string, input: RmcInput) => {
        const calc = build(input);
        calcs = [calc, ...calcs];
        return wait({ calc });
    },

    update: (_projectId: string, calcId: string, input: RmcInput) => {
        const before = find(calcId);
        const calc = build(input, before);
        calcs = calcs.map((c) => (c.id === calcId ? calc : c));
        return wait({ calc });
    },

    archive: (_projectId: string, calcId: string, archive: boolean) => {
        find(calcId);
        calcs = calcs.map((c) => (c.id === calcId ? { ...c, archived: archive } : c));
        return wait({ ok: true as const });
    },

    remove: (_projectId: string, calcId: string) => {
        if (!find(calcId).archived) return Promise.reject(new Error("Archive the calculation first, then delete it."));
        calcs = calcs.filter((c) => c.id !== calcId);
        return wait({ ok: true as const });
    },

    /** Pretends to add the lines to Materials (nothing reaches the Materials tab) */
    toMaterials: (_projectId: string, calcId: string, body: { how: "RMC" | "SITE"; date: string; lines: MaterialLine[] }) => {
        find(calcId);
        calcs = calcs.map((c) => (c.id === calcId ? { ...c, addedAs: body.how, addedToMaterialsAt: new Date().toISOString() } : c));
        return wait({ added: body.lines.map((l) => ({ name: l.name, quantity: l.quantity, unit: l.unit, addedToExisting: false })) });
    },
};