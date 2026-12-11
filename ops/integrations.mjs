// These adapters accept only an injected isolated transport and reserved fixture identities.
// Deploying a live OAuth transport requires separate integration and release review.
export function calendarFixtureAdapter(transport, calendar) {
  if (!/^[a-z0-9-]+@example\.invalid$/.test(calendar)) throw Error("Isolated calendar required");
  const base="/calendar/v3/calendars/"+encodeURIComponent(calendar)+"/events";
  async function availability(start,end) {
    const result=await transport("POST","/calendar/v3/freeBusy",{timeMin:start,timeMax:end,items:[{id:calendar}]});
    const entry=result.calendars?.[calendar];
    if(!entry || entry.errors?.length || !Array.isArray(entry.busy)) throw Error("Calendar availability unverified");
    return entry.busy;
  }
  return {availability, async create(id,start,end,approved) {
    if(approved!==true || !/^[0-9a-v]{5,64}$/.test(id) || !Number.isFinite(Date.parse(start)) || !(Date.parse(end)>Date.parse(start))) throw Error("Invalid event");
    if((await availability(start,end)).length) throw Error("Slot unavailable");
    return transport("POST",base+"?sendUpdates=none",{id,summary:"Synthetic founder meeting",start:{dateTime:start},end:{dateTime:end},reminders:{useDefault:false}});
  }};
}

export async function syncFixtureContact(transport, source, contact) {
  if (!/^[-a-z0-9]+@example\.invalid$/.test(source.email) || !/^\d+$/.test(contact) || source.verified !== true) throw Error("Verified fixture required");
  const account=await transport("GET","/account-info/v3/details");
  if(String(account.portalId)!=="248210928") throw Error("ACCOUNT_MISMATCH");
  const path="/crm/v3/objects/contacts/"+contact;
  const current=await transport("GET",path+"?properties=email,firstname");
  if(current.archived || current.id!==contact || current.properties?.email!==source.email) throw Error("Contact mismatch");
  if(!source.firstName || current.properties.firstname===source.firstName) return "unchanged";
  if(current.properties.firstname) throw Error("Founder review required");
  await transport("PATCH",path,{properties:{firstname:source.firstName}});
  return "updated";
}
