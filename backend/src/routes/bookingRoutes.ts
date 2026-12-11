import { Router } from "express";
import { BookingController } from "../controllers/bookingController";
import { authenticate } from "../middleware/auth";
import { BookingRepository } from "../repositories/BookingRepository";
import { EventRepository } from "../repositories/EventRepository";
import { BookingService } from "../services/BookingService";

const controller = new BookingController(
  new BookingService(new EventRepository(), new BookingRepository())
);

const router = Router();
router.use(authenticate);
router.get("/me", controller.listMine);
router.post("/:id/cancel", controller.cancel);

export default router;