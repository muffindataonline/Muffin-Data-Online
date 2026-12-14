const body = "Would you be open to a founder-led meeting? Please share your preferred date, time and timezone. Reply STOP to opt out.\n\nBest regards,\nKush Soni\nFounder & Managing Director\nMuffin Data\nhttps://muffindata.online";

export function prepareMeeting(slot) {
  let intro = "Thanks for your enquiry. ";
  if (slot !== undefined) {
    if (typeof slot !== 'string' || !/^20\d\d-\d\d-\d\dT\d\d:\d\dZ$/.test(slot) ||
        !Number.isFinite(Date.parse(slot)) || new Date(slot).toISOString() !== slot.slice(0,-1) + ':00.000Z') return null;
    intro = 'Would ' + slot.slice(0,10) + ' at ' + slot.slice(11,16) + ' UTC work for you? ';
  }
  return { subject: 'Re: Founder-led call', text: intro + body };
}

export function controlledDraft(subject, text, now) {
  if (subject !== 'Re: Founder-led call' || typeof text !== 'string') return false;
  const slot = /^Would (\d{4}-\d\d-\d\d) at (\d\d:\d\d) UTC/.exec(text);
  if (slot && !(Date.parse(slot[1] + 'T' + slot[2] + 'Z') > Date.parse(now))) return false;
  return prepareMeeting(slot ? slot[1] + 'T' + slot[2] + 'Z' : undefined)?.text === text;
}

export const requestsStop = text => /^\s*(?:stop\b|unsubscribe\b|opt[ -]?out\b|(?:please )?(?:do not|don't) (?:email|contact)\b)/im.test(text);
