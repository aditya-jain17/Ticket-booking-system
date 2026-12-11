import type { NextFunction, Request, Response } from "express";
import type { EventService } from "../services/EventService";
import { parseOrThrow } from "../utils/parseOrThrow";
import { createEventSchema, listQuerySchema, searchQuerySchema } from "../validators/eventValidator";

/** HTTP layer only. */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(createEventSchema, req.body);
      res.status(201).json(await this.eventService.create(input));
    } catch (err) {
      next(err);
    }
  };

    search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = parseOrThrow(searchQuerySchema, req.query);
      res.status(200).json(await this.eventService.search(query));
    } catch (err) {
      next(err);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = parseOrThrow(listQuerySchema, req.query);
      res.status(200).json(await this.eventService.list(query));
    } catch (err) {
      next(err);
    }
  };
}