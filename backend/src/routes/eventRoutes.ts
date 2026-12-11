import { Router } from "express";
import { EventController } from "../controllers/eventController";
import { authenticate, requireRole } from "../middleware/auth";
import { EventRepository } from "../repositories/EventRepository";
import { EventService } from "../services/EventService";

const controller = new EventController(new EventService(new EventRepository()));

const router = Router();
router.use(authenticate);
router.post("/", requireRole("ADMIN"), controller.create);
router.get("/", controller.list);
router.get("/search", controller.search);
router.get("/", controller.list);
router.put("/:id", requireRole("ADMIN"), controller.update);
router.delete("/:id", requireRole("ADMIN"), controller.remove);

export default router;