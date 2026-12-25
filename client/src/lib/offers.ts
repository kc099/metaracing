// Time-limited offers. Each one disappears from the site on its own after `until`
// (venue time), so nothing needs to be redeployed when an offer ends.

export type Offer = { id: string; until: string };

export const FESTIVE = {
  id: "festive-2026",
  // "Offer valid till Jan 18th": through the end of 18 January 2027, Vijayawada time
  until: "2027-01-18T23:59:59+05:30",
  untilLabel: "18 Jan",
  simRacingOff: 10,
  ps5HappyHours: { from: "11 AM", to: "4 PM", perHour: 250, twoHours: 400 },
};

export function isLive(offer: Offer, now: Date = new Date()): boolean {
  return now.getTime() <= new Date(offer.until).getTime();
}
