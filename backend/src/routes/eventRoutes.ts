import { Router } from "express";
import { EventController } from "../controllers/eventController";
import { authenticate, requireRole } from "../middleware/auth";
import { EventRepository } from "../repositories/EventRepository";
import { EventService } from "../services/EventService";
import { BookingController } from "../controllers/bookingController";
import { BookingRepository } from "../repositories/BookingRepository";
import { BookingService } from "../services/BookingService";
import { EventDeletionService } from "../services/EventDeletionService";



const eventRepository = new EventRepository();
const bookingRepository = new BookingRepository();
const bookingController = new BookingController(
  new BookingService(eventRepository, new BookingRepository())
);
const controller = new EventController(
  new EventService(eventRepository),
  new EventDeletionService(eventRepository, bookingRepository)
);

const router = Router();

router.use(authenticate);
router.post("/", requireRole("ADMIN"), controller.create);
router.get("/", controller.list);
router.get("/search", controller.search);
router.get("/", controller.list);
router.put("/:id", requireRole("ADMIN"), controller.update);
router.delete("/:id", requireRole("ADMIN"), controller.remove);
router.post("/:id/book", bookingController.book);
router.post("/:id/add-seats", requireRole("ADMIN"), controller.addSeats);

export default router;