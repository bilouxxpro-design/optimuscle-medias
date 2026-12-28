/** Jour de Paris au format AAAA-MM-JJ */
export const jourParis = (d: Date | string = new Date()) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Europe/Paris" });
export const minuit = (jour: string) => { const u = Date.parse(jour + "T00:00:00Z"), d = new Date(u), h = +d.toLocaleString("en-GB", { timeZone: "Europe/Paris", hour: "2-digit", hourCycle: "h23" }); return new Date(u - h * 36e5); };
export const debutJour = () => minuit(jourParis()).toISOString();
export const finJour = () => new Date(+minuit(jourParis()) + 864e5 - 1).toISOString();
/** Lundis (Paris) des n dernières semaines, la plus ancienne d'abord */
export function semaines(n: number) { const a = new Date(jourParis() + "T12:00:00Z"); a.setUTCDate(a.getUTCDate() - ((a.getUTCDay() + 6) % 7)); return Array.from({ length: n }, (_, i) => { const d = new Date(a); d.setUTCDate(d.getUTCDate() - 7 * (n - 1 - i)); return d.toISOString().slice(0, 10); }); }
