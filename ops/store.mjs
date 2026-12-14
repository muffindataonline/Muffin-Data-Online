import { DatabaseSync } from "node:sqlite";
import { prepareReply } from "./replies.mjs";

export function openWorkspace(path = ":memory:") {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS mail(id INTEGER PRIMARY KEY, folder TEXT NOT NULL,uid INTEGER NOT NULL,messageId TEXT NOT NULL,thread TEXT NOT NULL,subject TEXT NOT NULL,body TEXT NOT NULL,UNIQUE(folder,uid),UNIQUE(folder,messageId)); CREATE TABLE IF NOT EXISTS drafts(id INTEGER PRIMARY KEY REFERENCES mail(id),kind TEXT NOT NULL,body TEXT NOT NULL,state TEXT NOT NULL,version INTEGER NOT NULL); CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY,at TEXT DEFAULT CURRENT_TIMESTAMP,action TEXT NOT NULL,record INTEGER); CREATE TABLE IF NOT EXISTS meetings(id TEXT PRIMARY KEY,start INTEGER NOT NULL,end INTEGER NOT NULL,state TEXT NOT NULL); CREATE TABLE IF NOT EXISTS contacts(source TEXT PRIMARY KEY,contact TEXT NOT NULL UNIQUE,company TEXT NOT NULL);");
  return db;
}
export async function seed(db) {
  const items = [
    {folder:"INBOX",uid:1,messageId:"<one@example.invalid>",thread:"sample",subject:"Licensing enquiry",body:"We are interested in selling material."},
    {folder:"INBOX",uid:2,messageId:"<two@example.invalid>",thread:"pricing",subject:"Pricing request",body:"Could we discuss pricing?"},
    {folder:"Sent",uid:1,messageId:"<three@example.invalid>",thread:"sample",subject:"Earlier discussion",body:"Synthetic prior correspondence."}
  ];
  for (const item of items) {
    const result = await prepareReply(item,{portal:248210928,genuine:true,consent:true,lawfulBasis:true,suppressed:false,duplicate:false,reserved:false,historyChecked:true,sourceChecked:true,hold:false});
    db.exec("BEGIN IMMEDIATE");
    try {
      const row = db.prepare("INSERT INTO mail(folder,uid,messageId,thread,subject,body) VALUES(?,?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING id").get(item.folder,item.uid,item.messageId,item.thread,item.subject,item.body);
      if (row && item.folder==="INBOX") db.prepare("INSERT INTO drafts VALUES(?,?,?,?,1)").run(row.id,result.kind,result.text || "",result.state);
      db.exec("COMMIT");
    } catch (error) { db.exec("ROLLBACK"); throw error; }
  }
}
export function saveDraft(db,id,version,body,requestReview) {
  if (!Number.isSafeInteger(id) || !Number.isSafeInteger(version) || !body.trim() || body.length > 6000) return false;
  db.exec("BEGIN IMMEDIATE");
  try {
    const updated=db.prepare("UPDATE drafts SET body=?,state=?,version=version+1 WHERE id=? AND version=? AND id IN (SELECT id FROM mail WHERE folder='INBOX' AND uid<>54)").run(body,requestReview ? "founder review requested" : "edited",id,version);
    if (updated.changes) db.prepare("INSERT INTO audit(action,record) VALUES(?,?)").run(requestReview?"review requested":"draft saved",id);
    db.exec("COMMIT"); return updated.changes === 1;
  } catch(error) { db.exec("ROLLBACK"); throw error; }
}
// Isolated mapping adapter never adopts an uncertain or conflicting remote record.
export function reconcileContact(db, source, match) {
  if (match.portal !== 248210928 || match.verified !== true || !source || !match.contact || !match.company) throw Error("Unverified CRM mapping");
  const prior = db.prepare("SELECT * FROM contacts WHERE source=? OR contact=?").all(source,match.contact);
  if (prior.length) {
    if (prior.length === 1 && prior[0].source === source && prior[0].contact === match.contact && prior[0].company === match.company) return "unchanged";
    throw Error("CRM mapping conflict");
  }
  db.prepare("INSERT INTO contacts VALUES(?,?,?)").run(source,match.contact,match.company);
  return "linked";
}
