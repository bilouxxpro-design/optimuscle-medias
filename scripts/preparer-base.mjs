// Prépare la base au démarrage : rôles Supabase, puis tables. Relançable sans danger.
import fs from "node:fs";import path from "node:path";import pg from "pg";
const url=process.env.BASE_ADMIN_URL;if(!url){console.log("base : supabase.com, rien à préparer");process.exit(0)}
const lire=f=>fs.readFileSync(path.join(import.meta.dirname,"..","base",f),"utf8"),pause=s=>new Promise(r=>setTimeout(r,s*1000));
async function relie(){for(let i=0;;i++){const c=new pg.Client(url);try{await c.connect();return c}catch(e){if(i>40)throw e;await pause(2)}}}
const c=await relie();await c.query(lire("1-roles.sql"));
const mdp=c.escapeLiteral(process.env.BASE_MDP_INTERNE);
await c.query(`alter role authenticator password ${mdp}; alter role supabase_auth_admin password ${mdp}`);
for(let i=0;;i++){const r=await c.query("select to_regclass('auth.users') t, to_regprocedure('auth.uid()') u");if(r.rows[0].t&&r.rows[0].u)break;if(i>60)throw Error("le service de connexion n'a pas démarré");await pause(2)}
await c.query("grant usage on schema auth to anon, authenticated, service_role; grant execute on all functions in schema auth to anon, authenticated, service_role; grant references on auth.users to postgres");
await c.query(lire("2-schema.sql"));await c.end();console.log("base prête");
