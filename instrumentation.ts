export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.RELAIS_PORT) return;
  const g = globalThis as unknown as { relais?: boolean }; if (g.relais) return; g.relais = true;
  (await import("./lib/relais")).relais(+process.env.RELAIS_PORT);
  if (process.env.CONTROLE) setTimeout(async () => (await import("./lib/controle")).controle(process.env.CONTROLE!), 4000);
}
