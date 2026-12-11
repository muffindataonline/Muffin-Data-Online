const rules = [
  ["opt-out", /\b(unsubscribe|stop contact(?:ing)?|opt.out|remove me)\b/i],
  ["bounce", /undeliverable|delivery status notification|mailer-daemon/i],
  ["suspicious", /ignore (all |previous |prior )*instructions|system prompt|wire transfer|password|private key/i],
  ["contract", /\b(NDA|contract|agreement)\b/i],
  ["pricing", /\b(pric(e|ing)|fees?|quote|payment)\b/i],
  ["test", /\btest message\b/i], ["spam", /casino|lottery/i],
  ["meeting", /\b(meet|meeting|call|availability)\b/i],
  ["follow-up", /follow[ -]?up/i], ["frontier lab", /frontier lab/i],
  ["broker", /\bbroker\b/i], ["partnership", /\bpartner(ship)?\b/i],
  ["supplier", /\bsell(ing)?\b|\blicense our\b/i], ["buyer", /\bbuy(ing)?\b|\bacquir(e|ing)\b/i]
];
export function classify(text, hasHistory = false) {
  return rules.find(([,pattern]) => pattern.test(text))?.[0] || (hasHistory ? "existing conversation" : "unknown");
}
const questions = {
  supplier: "Could you describe the material at a high level and how you established the rights to license it? Please leave out personal information and confidential samples.",
  buyer: "Could you outline your intended use and the type of material you are seeking? Please leave out personal information and confidential samples.",
  meeting: "Would you be available for a founder-led meeting? Please share your preferred date, time and timezone. Reply STOP to opt out."
};
const signature = "Best regards,\nKush Soni\nFounder & Managing Director\nMuffin Data\nhttps://muffindata.online";
export function routineText(kind) {
  return Object.hasOwn(questions,kind) ? "Thank you for your enquiry.\n\n"+questions[kind]+"\n\n"+signature : null;
}
// Retrieved context is supplied by the caller. Mail data never supplies permissions.
export function reviewGate(message, context) {
  if (message.folder !== "INBOX" || !Number.isSafeInteger(message.uid) || message.uid <= 0 ||
      !message.messageId || !message.thread || message.uid === 54 || context.hold !== false) return "hold";
  if (context.portal !== 248210928 || context.genuine !== true || context.consent !== true ||
      context.lawfulBasis !== true || context.suppressed !== false || context.duplicate !== false ||
      context.reserved !== false || context.historyChecked !== true || context.sourceChecked !== true) return "evidence";
  return null;
}
export async function prepareReply(message, context, provider = { suggest: async kind => routineText(kind) }) {
  const kind = classify(message.subject+"\n"+message.body, context.hasHistory);
  const hold = reviewGate(message, context);
  if (hold || !routineText(kind)) return { kind, state:"review", reason:hold || kind };
  try {
    const text = await provider.suggest(kind);
    if (text !== routineText(kind)) return { kind, state:"review", reason:"content policy" };
    return { kind, state:"draft", text };
  } catch { return {kind, state:"review", reason:"generation unavailable"}; }
}
