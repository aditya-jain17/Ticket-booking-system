import type { NewEvent } from "../repositories/EventRepository";

const DAY_MS = 86_400_000;

export const buildSampleEvents = (now: Date): NewEvent[] => {
  const inDays = (days: number): Date => new Date(now.getTime() + days * DAY_MS);

  return [
    { code: "CON-ROCK-01", name: "Rock Night Live", venue: "City Arena", category: "CONCERT", startsAt: inDays(5), priceCents: 4999, seatsAvailable: 200 },
    { code: "CON-JAZZ-02", name: "Jazz Under the Stars", venue: "Lakeside Amphitheatre", category: "CONCERT", startsAt: inDays(12), priceCents: 3550, seatsAvailable: 120 },
    { code: "CON-EDM-03", name: "Electric Pulse Festival", venue: "Riverfront Grounds", category: "CONCERT", startsAt: inDays(30), priceCents: 7500, seatsAvailable: 500 },

    { code: "CNF-TECH-01", name: "Tech Summit 2026", venue: "Expo Centre", category: "CONFERENCE", startsAt: inDays(8), priceCents: 19900, seatsAvailable: 300 },
    { code: "CNF-AI-02", name: "AI in Practice Conference", venue: "Grand Convention Hall", category: "CONFERENCE", startsAt: inDays(21), priceCents: 14950, seatsAvailable: 250 },
    { code: "CNF-STRT-03", name: "Startup Founders Meet", venue: "Innovation Hub", category: "CONFERENCE", startsAt: inDays(45), priceCents: 4900, seatsAvailable: 80 },

    { code: "SPT-DERBY-01", name: "City Derby", venue: "City Stadium", category: "SPORTS", startsAt: inDays(6), priceCents: 1500, seatsAvailable: 1000 },
    { code: "SPT-CRIC-02", name: "T20 Championship Final", venue: "National Cricket Ground", category: "SPORTS", startsAt: inDays(18), priceCents: 2500, seatsAvailable: 800 },
    { code: "SPT-MARA-03", name: "City Marathon", venue: "Central Park Start Line", category: "SPORTS", startsAt: inDays(40), priceCents: 999, seatsAvailable: 2000 },

    { code: "THR-HAML-01", name: "Hamlet: A Modern Retelling", venue: "Royal Theatre", category: "THEATRE", startsAt: inDays(4), priceCents: 2999, seatsAvailable: 150 },
    { code: "THR-MUSI-02", name: "Midnight Musical", venue: "Opera House", category: "THEATRE", startsAt: inDays(15), priceCents: 5500, seatsAvailable: 220 },
    { code: "THR-COME-03", name: "Stand-Up Comedy Evening", venue: "Playhouse Studio", category: "THEATRE", startsAt: inDays(25), priceCents: 1800, seatsAvailable: 90 },
  ];
};