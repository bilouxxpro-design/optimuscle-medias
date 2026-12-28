import "server-only";
import http from "node:http"; import net from "node:net"; import { portOk, resout } from "./reseau";
/** Relais du navigateur d'analyse : il ne peut joindre que des sites publics, jamais le réseau du serveur. */
export function relais(port: number) {
  const s = http.createServer((q, r) => {
    let u: URL; try { u = new URL(q.url!); } catch { r.writeHead(400).end(); return; } if (u.protocol !== "http:" || !portOk(u.port) || net.isIP(u.hostname.replace(/[[\]]/g, ""))) { r.writeHead(403).end(); return; }
    const h = { ...q.headers }; delete h["proxy-connection"]; const x = http.request(u, { method: q.method, headers: h, lookup: resout, timeout: 20000 }, y => { r.writeHead(y.statusCode!, y.headers); y.pipe(r); }); x.on("error", () => { if (!r.headersSent) r.writeHead(502); r.end(); }); x.on("timeout", () => x.destroy()); q.pipe(x);
  });
  s.on("connect", (q, a: net.Socket, tete) => { const i = q.url!.lastIndexOf(":"), h = q.url!.slice(0, i).replace(/[[\]]/g, ""), p = q.url!.slice(i + 1); a.on("error", () => {}); if (!portOk(p) || net.isIP(h)) { a.end("HTTP/1.1 403 Interdit\r\n\r\n"); return; }
    const b = net.connect({ host: h, port: +p, lookup: resout }, () => { a.write("HTTP/1.1 200 OK\r\n\r\n"); if (tete.length) b.write(tete); b.pipe(a); a.pipe(b); }); b.setTimeout(30000, () => b.destroy()); b.on("error", () => a.destroy()); a.on("close", () => b.destroy()); b.on("close", () => a.destroy()); });
  s.on("error", e => console.error("relais", e.message)); s.listen(port, () => console.log("relais prêt"));
}
