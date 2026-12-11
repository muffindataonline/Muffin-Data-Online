function instant(value) {
  if (typeof value !== "string" || !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d)?(Z|[+-]\d\d:\d\d)$/.test(value)) throw Error("Explicit UTC offset required");
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw Error("Invalid time");
  return ms;
}
export function displayTime(ms, zone) {
  return new Intl.DateTimeFormat("en-GB",{ timeZone:zone, dateStyle:"medium", timeStyle:"short" }).format(ms);
}
// Isolated coordinator. There is deliberately no Google transport or guest list in this fixture.
export function changeMeeting(db, proposal, settings, now) {
  if (proposal.verified !== true || proposal.agreed !== true || proposal.permitted !== true || proposal.calendar !== settings.calendar ||
      !settings.calendar.endsWith(".invalid") || !/^[a-z0-9-]{1,80}$/.test(proposal.id)) throw Error("Meeting authorization required");
  const begin = instant(proposal.start);
  const finish = begin + settings.minutes * 60000;
  const gap = settings.buffer * 60000;
  if (![settings.minutes,settings.buffer,settings.notice].every(Number.isSafeInteger) ||
      settings.minutes <= 0 || settings.buffer < 0 || settings.notice < 0 || !Number.isFinite(now)) throw Error("Incomplete settings");
  const date = displayTime(begin,settings.zone);
  db.exec("BEGIN IMMEDIATE");
  try {
    const previous = db.prepare("SELECT * FROM meetings WHERE id=?").get(proposal.id);
    if (previous && previous.start === begin && previous.end === finish && previous.state === "confirmed") {
      db.exec("COMMIT"); return "unchanged";
    }
    if (previous && (proposal.previousStart !== previous.start || previous.state !== "confirmed")) throw Error("Stale proposal");
    const local = ms => {
      const parts = new Intl.DateTimeFormat("en-GB",{timeZone:settings.zone,weekday:"short",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(ms);
      const p = Object.fromEntries(parts.map(({type,value})=>[type,value]));
      return {day:p.year+"-"+p.month+"-"+p.day, weekday:p.weekday,time:p.hour+":"+p.minute};
    };
    const from=local(begin), to=local(finish);
    const windows=[...(settings.hours || []),...(settings.internationalWindows || [])];
    if (!settings.days?.includes(from.weekday) || from.day!==to.day || settings.holidays?.includes(from.day) ||
        !windows.some(([open,close])=>open<=from.time && close>=to.time) ||
        !Number.isInteger(settings.dailyLimit) || settings.dailyLimit<1) throw Error("Outside scheduling preferences");
    const existing=db.prepare("SELECT start FROM meetings WHERE id<>? AND state='confirmed' AND start BETWEEN ? AND ?").all(proposal.id,begin-86400000,begin+86400000);
    const blocked=(settings.blocked || []).some(([start,end])=>instant(start)<finish+gap && instant(end)>begin-gap);
    if (blocked || existing.filter(row=>local(row.start).day===from.day).length>=settings.dailyLimit ||
        begin < now + settings.notice * 60000 || db.prepare("SELECT 1 FROM meetings WHERE id<>? AND state='confirmed' AND start<? AND end>?").get(proposal.id,finish+gap,begin-gap)) throw Error("Slot unavailable");
    db.prepare("INSERT INTO meetings VALUES(?,?,?,'confirmed') ON CONFLICT(id) DO UPDATE SET start=excluded.start,end=excluded.end").run(proposal.id,begin,finish);
    db.exec("COMMIT"); return date;
  } catch (error) { db.exec("ROLLBACK"); throw error; }
}
export function cancelMeeting(db,id,expectedStart,confirmed) {
  if (confirmed !== true) throw Error("Cancellation agreement required");
  return db.prepare("UPDATE meetings SET state='cancelled' WHERE id=? AND start=? AND state='confirmed'").run(id,expectedStart).changes;
}
