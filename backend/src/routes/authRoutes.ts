import { Router } from "express";
import { AuthController } from "../controllers/authController";
import { UserRepository } from "../repositories/UserRepository";
import { AuthService } from "../services/AuthService";

const controller = new AuthController(new AuthService(new UserRepository()));

const router = Router();
router.post("/register", controller.register);
router.post("/login", controller.login);

export default router;