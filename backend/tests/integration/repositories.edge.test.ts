import mongoose from "mongoose";
import { BookingRepository } from "../../src/repositories/BookingRepository";
import { EventRepository } from "../../src/repositories/EventRepository";
import { BookingModel } from "../../src/models/Booking";
import { EventModel } from "../../src/models/Event";
import { connectTestDb, clearTestDb, closeTestDb } from "../helpers/db";

const events = new EventRepository();
const bookings = new BookingRepository();
const BAD = "not-an-object-id";

beforeAll(connectTestDb);
afterEach(clearTestDb);
afterAll(closeTestDb);

describe("repositories: malformed ids never throw", () => {
  it("EventRepository returns null/false", async () => {
    expect(await events.findById(BAD)).toBeNull();
    expect(await events.update(BAD, { name: "x" })).toBeNull();
    expect(await events.deleteById(BAD)).toBe(false);
    expect(await events.reserveSeats(BAD, 1, new Date())).toBeNull();
    expect(await events.incrementSeats(BAD, 1)).toBeNull();
  });

  it("BookingRepository returns null/empty/0", async () => {
    expect(await bookings.findById(BAD)).toBeNull();
    expect(await bookings.markCancelled(BAD, new Date())).toBeNull();
    expect(await bookings.findByUserWithEvent(BAD)).toEqual([]);
    expect(await bookings.countConfirmedByEvent(BAD)).toBe(0);
    await expect(bookings.deleteByEvent(BAD)).resolves.toBeUndefined();
  });
});

describe("BookingRepository.findByUserWithEvent", () => {
  it("skips bookings whose event no longer exists", async () => {
    const userId = new mongoose.Types.ObjectId();
    await BookingModel.create({
      userId,
      eventId: new mongoose.Types.ObjectId(), // no such event
      tickets: 1,
      totalPriceCents: 100,
      bookedAt: new Date(),
      status: "CONFIRMED",
    });
    expect(await bookings.findByUserWithEvent(userId.toString())).toEqual([]);
  });

  it("markCancelled returns null when the booking is already cancelled", async () => {
    const event = await EventModel.create({
      code: "E-1", name: "Evt", venue: "Hall", category: "THEATRE",
      startsAt: new Date(Date.now() + 86_400_000), priceCents: 100, seatsAvailable: 5,
    });
    const doc = await BookingModel.create({
      userId: new mongoose.Types.ObjectId(),
      eventId: event._id,
      tickets: 1,
      totalPriceCents: 100,
      bookedAt: new Date(),
      status: "CANCELLED",
      cancelledAt: new Date(),
    });
    expect(await bookings.markCancelled(doc._id.toString(), new Date())).toBeNull();
  });
});