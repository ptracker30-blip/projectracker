import { CFT_PER_M3, BAG_KG } from "./calc";

/*
 * Add to Materials: if the project already counts a material in another unit (sand in cft, cement in kg), the
 * quantity is turned into that unit, so it adds to the same line. Units we can't turn into each other are flagged.
 */

const norm = (u: string) => u.trim().toLowerCase().replace(/[\s.]/g, "");
const M3 = ["m3", "m³", "cum", "cubicmetre", "cubicmeter", "cubicm"];
const CFT = ["cft", "cuft", "ft3", "cubicfeet", "cubicfoot"];
const BAGS = ["bag", "bags"];
const KG = ["kg", "kgs"];
const TONNE = ["t", "ton", "tons", "tonne", "tonnes", "mt"];

type Family = "volume" | "cement";
const factor = (u: string): { family: Family; per: number } | null => {
    const n = norm(u);
    if (M3.includes(n)) return { family: "volume", per: 1 };
    if (CFT.includes(n)) return { family: "volume", per: 1 / CFT_PER_M3 };
    if (BAGS.includes(n)) return { family: "cement", per: BAG_KG };
    if (KG.includes(n)) return { family: "cement", per: 1 };
    if (TONNE.includes(n)) return { family: "cement", per: 1000 };
    return null;
};

/** The quantity in the wanted unit, or null when the two units can't be turned into each other */
export function convert(quantity: number, from: string, to: string): number | null {
    if (norm(from) === norm(to)) return quantity;
    const a = factor(from);
    const b = factor(to);
    if (!a || !b || a.family !== b.family) return null;
    return Math.round(((quantity * a.per) / b.per) * 1000) / 1000;
}