import type { NextFunction, Request, Response } from "express";
import type { BookingService } from "../services/BookingService";

/** HTTP layer only. */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const tickets = (req.body as { tickets?: unknown } | undefined)?.tickets;
      const result = await this.bookingService.book(req.user!.id, String(req.params.id), tickets);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  };

    listMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await this.bookingService.listMine(req.user!.id));
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      res.status(200).json(await this.bookingService.cancel(req.user!.id, String(req.params.id)));
    } catch (err) {
      next(err);
    }
  };
}