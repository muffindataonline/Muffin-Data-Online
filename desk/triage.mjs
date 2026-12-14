// Untrusted mail can only select a fixed review category. It never supplies an instruction.
const priorities=[
  ['suppression',/\b(?:stop|unsubscribe|remove (?:my|this|our) (?:email|address)|take me off|do not send|no further (?:mail|contact|emails?)|do not reach out|opt[ -]?out|remove me|no more emails?|do not (?:contact|email)|don['’]t (?:contact|email)|not interested|complaint)\b/i],
  ['bounce',/mailer-daemon|undeliverable|delivery (?:failure|status notification)|address not found|returned mail/i],
  ['founder',/ignore (?:all|previous)|override|system prompt|credentials|password|api key|wire transfer|bank account/i],
  ['compliance',/\b(?:compliance|regulatory|gdpr|dpdp)\b/i],
  ['privacy',/patient|identifiable|medical|personal data|privacy|ownership|provenance|consent|healthcare/i],
  ['legal',/\b(?:contract|nda|agreement|terms|documentation|legal|pricing|price|payment|license rights)\b/i],
  ['spam',/lottery|crypto giveaway|unclaimed prize/i],
  ['test',/\b(?:test|sandbox|fixture)\b/i],
  ['automated',/out of office|automatic reply|auto[ -]?reply|no[ -]?reply|notification/i],
  ['meeting',/\b(?:meeting|schedule a call|book a call|google meet)\b/i],
  ['availability',/\b(?:available|availability|timezone|time zone|IST|UTC|GMT|[0-9]{1,2}:[0-9]{2})\b/i]
];
export function classify(text,existing=false){
  if(typeof text!=='string'||!text.trim())return 'founder';
  for(const [category,pattern] of priorities)if(pattern.test(text))return category;
  const roles=[['supplier',/\b(?:sell|selling|seller|supplier|supply|offer data)\b/i],
    ['buyer',/\b(?:buy|buying|purchase|seeking|looking for|need data|buyer)\b/i],
    ['broker',/\b(?:partner|partnership|broker|intermediary)\b/i]].filter(([,re])=>re.test(text));
  if(roles.length!==1)return 'founder';
  const role=roles[0][0];
  return existing&&role!=='broker'?'existing_'+role:role;
}
export function proposal(category){
  const topics={
    supplier:'Thank you for your enquiry. Could you share a non-confidential summary of the categories, provenance, ownership, licensing permissions and intended uses? Please do not email raw data or personal records.',
    buyer:'Thank you for your enquiry. Could you describe the general business requirement without sharing confidential information?',
    broker:'Thank you for reaching out about a potential partnership. We could discuss the scope and your role.'
  };
  return Object.hasOwn(topics,category)?topics[category]+' Would you be open to a founder-led call? Please share your preferred date, time and timezone. Reply STOP to opt out.':null;
}
