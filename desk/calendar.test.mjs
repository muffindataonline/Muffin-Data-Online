import test from 'node:test';
import assert from 'node:assert/strict';
import {availability,approvedMeeting} from './calendar.mjs';

const organizer='muffindata.online@gmail.com';
const proposal={organizer,guest:'synthetic@example.invalid',start:'2099-01-01T00:00:00Z',
  end:'2099-01-01T00:30:00Z',zone:'Asia/Kolkata',caseHash:'a'.repeat(64)};
const env={CALENDAR_ENABLED:'true',CALENDAR_READ_ENABLED:'true',CALENDAR_TOKEN:'synthetic-token',
  CALENDAR_READ_TOKEN:'synthetic-read-token',BUSINESS_CALENDAR:organizer,
  MEETING_APPROVAL:{claimFounderApproved:async()=>true},MEETING_CRM:{recordVerified:async()=>true}};

function calendarFixture({busy=false,authorized=true}={}){
  const calls=[];
  let eventExists=false;
  const transport=async(url,options)=>{
    calls.push({url,method:options.method,body:options.body});
    if(url.endsWith('/users/me/calendarList/primary'))
      return Response.json({primary:true,id:organizer,accessRole:'owner',
        conferenceProperties:{allowedConferenceSolutionTypes:['hangoutsMeet']}});
    if(url.endsWith('/freeBusy'))
      return Response.json({calendars:{[organizer]:{busy:busy||eventExists?[{start:proposal.start,end:proposal.end}]:[]}}});
    if(url.includes('/events?')){
      eventExists=true;
      const body=JSON.parse(options.body);
      return Response.json({id:body.id});
    }
    if(url.includes('/events/')){
      const body=JSON.parse(calls.find(c=>c.url.includes('/events?')).body);
      return Response.json({id:body.id,status:'confirmed',organizer:{email:organizer},
        attendees:[{email:proposal.guest,responseStatus:'needsAction'}],start:body.start,end:body.end,
        conferenceData:{createRequest:{status:{statusCode:'success'}}},hangoutLink:'https://meet.google.com/abc-defg-hij'});
    }
    throw new Error('unexpected calendar request');
  };
  const configured={...env,
    ...(authorized?{}:{MEETING_APPROVAL:{claimFounderApproved:async()=>false}})};
  return {calls,transport,configured};
}

test('busy calendar slot blocks before event creation or founder approval claim',async()=>{
  const f=calendarFixture({busy:true});
  assert.equal(await approvedMeeting(f.configured,proposal,f.transport),'blocked');
  assert.equal(f.calls.filter(c=>c.url.includes('/events?')).length,0);
  assert.equal(f.calls.some(c=>c.url.endsWith('/freeBusy')),true);
});

test('repeated approved case does not create or invite twice after the first verified event',async()=>{
  const f=calendarFixture();
  assert.equal(await approvedMeeting(f.configured,proposal,f.transport),'event_verified');
  assert.equal(await approvedMeeting(f.configured,proposal,f.transport),'blocked');
  assert.equal(f.calls.filter(c=>c.url.includes('/events?')).length,1);
});

test('missing founder authorization prevents event creation',async()=>{
  const f=calendarFixture({authorized:false});
  assert.equal(await approvedMeeting(f.configured,proposal,f.transport),'blocked');
  assert.equal(f.calls.filter(c=>c.url.includes('/events?')).length,0);
});

test('availability reports a busy interval without creating an event',async()=>{
  const f=calendarFixture({busy:true});
  const result=await availability(f.configured,{start:proposal.start,end:proposal.end,zone:proposal.zone},f.transport);
  assert.equal(result.available,false);
  assert.equal(f.calls.filter(c=>c.url.includes('/events?')).length,0);
});
