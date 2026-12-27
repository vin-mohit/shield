export const TIPS: string[] = [
  "Real banks never ask for your PIN or one-time code. If someone does, it's a scam — every time.",
  "Feeling rushed? That's the scam talking. Pause, breathe, and verify through the official app.",
  "Hover over (or long-press) a link before tapping. If the address looks odd, don't go there.",
  "Turn on two-step verification for your email first. It's the key to all your other accounts.",
  "Gift cards are for gifts. Nobody legit — not your boss, not the tax office — wants payment in them.",
  "A password manager means you only need to remember one strong password. Everything else is automatic.",
  "Got a 'wrong number' text that turns friendly? Classic start of a romance or investment scam.",
  "Delivery texts asking for a small fee to 'release your parcel' are almost always fake.",
  "Update your phone this week. Most updates quietly fix security holes.",
  "If a deal sounds too good to be true, it's because someone made it up.",
  "Call back using the number on the back of your card — never the one in the message.",
  "Scammers can fake caller ID and sender names. Trust the content, not the label.",
  "Back up your photos today. Ransomware and lost phones are much less scary with a backup.",
  "Check haveibeenpwned.com once in a while to see if your email showed up in a breach.",
];

export function tipOfTheDay(date: Date = new Date()): string {
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start) / 86_400_000);
  return TIPS[day % TIPS.length] ?? TIPS[0]!;
}
