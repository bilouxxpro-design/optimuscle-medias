import "server-only";
import nodemailer from "nodemailer";
export class ErreurEnvoi extends Error {}
const poste = (user: string, pass: string) => nodemailer.createTransport({ host: process.env.SMTP_HOTE || "smtp.gmail.com", port: +(process.env.SMTP_PORT || 465), secure: process.env.SMTP_CLAIR !== "1", auth: { user, pass: pass.replace(/\s/g, "") }, connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 25000 });
const clair = (e: unknown) => new ErreurEnvoi((e as { code?: string }).code === "EAUTH" ? "Gmail refuse l'accès. Refais un mot de passe d'application et colle-le dans Réglages." : "Gmail ne répond pas. Le mail n'est pas parti.");
export async function essayerGmail(user: string, pass: string) { try { await poste(user, pass).verify(); } catch (e) { throw clair(e); } }
export async function envoyer(user: string, pass: string, nom: string, a: string, objet: string, corps: string) { try { await poste(user, pass).sendMail({ from: { name: nom, address: user }, to: { name: "", address: a }, subject: objet, text: corps }); } catch (e) { throw clair(e); } }
