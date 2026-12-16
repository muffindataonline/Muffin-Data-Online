// Private integration only. No public entrypoint, default credential or scheduled invitation.
import {createHash} from 'node:crypto';
import {readBoundedJson} from '../worker/mail-http.js';
const sha=s=>createHash('sha256').update(s).digest('hex');
const allowed='34a9b5ab540ea749fdfb9ab4107e9bcfc63bee31eb08ee64824f3e04775491cb';
const requireOk=x=>{if(!x)throw Error('calendar held')};
export function meetingTime(instant,timeZone){
  requireOk(typeof instant==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:00(?:Z|[+-]\d\d:\d\d)$/.test(instant));
  const date=instant.slice(0,10);
  requireOk(new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date && Number(instant.slice(11,13))<24);
  const display=zone=>new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeStyle:'short',timeZone:zone}).format(new Date(instant));
  requireOk(typeof timeZone==='string'&&timeZone.length>0);
  return {utc:new Date(instant).toISOString(),ist:display('Asia/Kolkata'),local:display(timeZone)};
}
async function businessCalendar(token,organizer,transport){
    requireOk(typeof token==='string'&&token.length>0&&!/\s/.test(token)&&sha(organizer)===allowed);
    const api=async(path,body)=>{
      const res=await transport('https://www.googleapis.com/calendar/v3/'+path,{method:body?'POST':'GET',
        headers:{authorization:'Bearer '+token,'content-type':'application/json'},
        body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(5000),redirect:'error'});
      requireOk(res.ok);
      return (await readBoundedJson(res.body)).parse();
    };
    const cal=await api('users/me/calendarList/primary');
    requireOk(cal.primary===true&&cal.id===organizer&&cal.accessRole==='owner'&&
      cal.conferenceProperties?.allowedConferenceSolutionTypes?.includes('hangoutsMeet'));
    return api;
}
export async function availability(env,{start,end,zone},transport=fetch){
  const organizer=env.BUSINESS_CALENDAR;
  requireOk(env.CALENDAR_READ_ENABLED==='true'&&organizer&&sha(organizer)===allowed);
  const begin=meetingTime(start,zone),finish=meetingTime(end,zone);
  requireOk(Date.parse(start)>Date.now()&&Date.parse(end)>Date.parse(start)&&Date.parse(end)-Date.parse(start)<=3600000);
  const api=await businessCalendar(env.CALENDAR_READ_TOKEN,organizer,transport);
  const free=(await api('freeBusy',{timeMin:begin.utc,timeMax:finish.utc,items:[{id:organizer}]})).calendars?.[organizer];
  requireOk(Array.isArray(free?.busy)&&free.errors===undefined);
  return {available:free.busy.length===0,start:begin,end:finish};
}
export async function approvedMeeting(env,proposal,transport=fetch){
  let claimed=false;
  try{
    const {organizer,guest,start,end,zone,caseHash}=proposal;
    requireOk(env.CALENDAR_ENABLED==='true'&&env.CALENDAR_TOKEN&&sha(organizer)===allowed&&
      /^[a-f0-9]{64}$/.test(caseHash)&&/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(guest)&&guest!==organizer);
    const begin=meetingTime(start,zone),finish=meetingTime(end,zone);
    requireOk(Date.parse(start)>Date.now()&&Date.parse(end)>Date.parse(start)&&Date.parse(end)-Date.parse(start)<=3600000);
    const id=sha('business-meeting-v1:'+caseHash);
    const event={id,summary:'Founder-led call',start:{dateTime:begin.utc,timeZone:zone},end:{dateTime:finish.utc,timeZone:zone},
      attendees:[{email:guest}],guestsCanInviteOthers:false,guestsCanModify:false,guestsCanSeeOtherGuests:false,
      conferenceData:{createRequest:{requestId:id,conferenceSolutionKey:{type:'hangoutsMeet'}}}};
    const fingerprint=sha(JSON.stringify([organizer,event]));
    const api=await businessCalendar(env.CALENDAR_TOKEN,organizer,transport);
    const base='calendars/'+encodeURIComponent(organizer)+'/events';
    const free=(await api('freeBusy',{timeMin:begin.utc,timeMax:finish.utc,items:[{id:organizer}]})).calendars?.[organizer];
    requireOk(Array.isArray(free?.busy)&&free.errors===undefined&&!free.busy.length);
    requireOk(typeof env.MEETING_CRM?.recordVerified==='function'&&
      await env.MEETING_APPROVAL.claimFounderApproved({id,fingerprint,organizer,guest,caseHash,start:begin.utc,end:finish.utc,zone})===true);
    claimed=true;
    const created=await api(base+'?conferenceDataVersion=1&sendUpdates=all',event);
    requireOk(created.id===id);
    const saved=await api(base+'/'+id);
    requireOk(saved.id===id&&saved.status==='confirmed'&&saved.organizer?.email===organizer&&
      saved.attendees?.length===1&&saved.attendees[0].email===guest&&Date.parse(saved.start.dateTime)===Date.parse(start)&&
      Date.parse(saved.end.dateTime)===Date.parse(end)&&saved.conferenceData?.createRequest?.status?.statusCode==='success'&&
      /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/.test(saved.hangoutLink));
    const response=saved.attendees[0].responseStatus??'needsAction';
    requireOk(['accepted','declined','tentative','needsAction'].includes(response));
    requireOk(await env.MEETING_CRM.recordVerified({id,caseHash,fingerprint,response})===true);
    return 'event_verified';
  }catch{return claimed?'reconcile_no_retry':'blocked'}
}
