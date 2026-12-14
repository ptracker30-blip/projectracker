/*
 * The RMC sums, kept apart from the screens so they are easy to check. The backend has the same file
 * (modules/rmc/rmc.calc.ts): keep the two alike.
 *
 * Each pour has its own grade (a roof slab M20, beams M25…):
 *   Volume of a pour = length × width × depth × how many (metres, so m³)
 *   Concrete to order = volume × (1 + wastage %)
 *   Dry volume = concrete to order × 1.54 (the mix shrinks when water is added)
 *   Cement = dry volume × cement part ÷ all parts of that pour's mix, × 1,440 kg/m³, in 50 kg bags
 *   Sand, aggregate = dry volume × their part ÷ all parts
 *   Water = cement kg × the grade's water–cement ratio (litres)
 * Ready-mix is ordered per grade (one truck carries one mix); a site mix adds every pour's materials together.
 */

/** The nominal mixes of IS 456 (cement : sand : aggregate) and the usual water–cement ratio for each */
export const GRADES = {
    M10: { ratio: [1, 3, 6], waterCement: 0.55 },
    M15: { ratio: [1, 2, 4], waterCement: 0.5 },
    M20: { ratio: [1, 1.5, 3], waterCement: 0.5 },
    M25: { ratio: [1, 1, 2], waterCement: 0.45 },
} as const;

/** CUSTOM takes a typed ratio (the site's own, or the supplier's design mix for M30 and above) */
export const GRADE_KEYS = ["M10", "M15", "M20", "M25", "CUSTOM"] as const;
export type Grade = (typeof GRADE_KEYS)[number];
export type Ratio = [number, number, number];

export const DRY_FACTOR = 1.54;
export const CEMENT_KG_PER_M3 = 1440;
export const BAG_KG = 50;
export const MIXER_M3 = 6; // one transit mixer
export const CFT_PER_M3 = 35.3147;
const CUSTOM_WATER_CEMENT = 0.5;

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export type Pour = { lengthM: number; widthM: number; depthM: number; count: number; grade: Grade; ratio: Ratio };

export const pourVolume = (p: Omit<Pour, "grade" | "ratio">) =>
    r3(Math.max(0, p.lengthM) * Math.max(0, p.widthM) * Math.max(0, p.depthM) * Math.max(0, p.count));

/** The ratio a pour uses: its grade's own, or the typed one for CUSTOM */
export const ratioFor = (grade: Grade, typed: Ratio): Ratio => {
    const fixed = GRADES[grade as keyof typeof GRADES];
    return fixed ? [...fixed.ratio] : typed;
};

export const waterCementFor = (grade: Grade) => GRADES[grade as keyof typeof GRADES]?.waterCement ?? CUSTOM_WATER_CEMENT;

const ratioText = (r: readonly number[]) => r.map((n) => +n.toFixed(2)).join(":");
/** The name a mix goes by: "M20", or "1:2:4" for a custom one */
export const mixName = (grade: Grade, ratio: Ratio) => (grade === "CUSTOM" ? ratioText(ratio) : grade);

/** Everything the calculation works out: totals, the ready-mix order per grade, and the site-mix materials */
export function mixTotals(pours: Pour[], wastagePct: number) {
    const extra = 1 + Math.max(0, wastagePct) / 100;
    const byMix = new Map<string, number>();
    let volume = 0;
    let cementKg = 0;
    let sand = 0;
    let aggregate = 0;
    let water = 0;
    for (const p of pours) {
        const ratio = ratioFor(p.grade, p.ratio);
        const v = pourVolume(p);
        const order = v * extra;
        volume += v;
        const name = mixName(p.grade, ratio);
        byMix.set(name, (byMix.get(name) ?? 0) + order);
        const parts = ratio[0] + ratio[1] + ratio[2];
        if (parts <= 0) continue;
        const dry = order * DRY_FACTOR;
        const kg = ((dry * ratio[0]) / parts) * CEMENT_KG_PER_M3;
        cementKg += kg;
        sand += (dry * ratio[1]) / parts;
        aggregate += (dry * ratio[2]) / parts;
        water += kg * waterCementFor(p.grade);
    }
    const grades = [...byMix.entries()]
        .map(([mix, m3]) => ({ mix, orderM3: r3(m3), mixers: Math.ceil(r3(m3) / MIXER_M3) }))
        .sort((a, b) => a.mix.localeCompare(b.mix, undefined, { numeric: true }));
    return {
        volumeM3: r3(volume),
        orderM3: r3(volume * extra),
        grades, // ready-mix: one order per grade
        mixers: grades.reduce((s, g) => s + g.mixers, 0),
        cementKg: Math.round(cementKg),
        cementBags: Math.ceil(cementKg / BAG_KG),
        sandM3: r3(sand),
        aggregateM3: r3(aggregate),
        waterL: Math.round(water),
    };
}

/** The grade buttons on a pour: name, and what it is usually used for */
export const GRADE_OPTIONS: { key: Grade; label: string; use: string }[] = [
    { key: "M10", label: "M10", use: "PCC, floors" },
    { key: "M15", label: "M15", use: "Floors, paths, light work" },
    { key: "M20", label: "M20", use: "Slabs, beams, columns, footings" },
    { key: "M25", label: "M25", use: "Heavier structural work" },
    { key: "CUSTOM", label: "Custom", use: "Your own mix, or the supplier's design mix for M30 and above" },
];

export const gradeLabel = (g: string) => GRADE_OPTIONS.find((o) => o.key === g)?.label ?? g;
/** "1 : 1.5 : 3" */
export const ratioSpaced = (r: readonly number[]) => r.map((n) => +n.toFixed(2)).join(" : ");