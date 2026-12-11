import type { NextFunction, Request, Response } from "express";
import type { EventService } from "../services/EventService";
import { parseOrThrow } from "../utils/parseOrThrow";
import { createEventSchema, listQuerySchema, searchQuerySchema, updateEventSchema } from "../validators/eventValidator";
import type { EventDeletionService } from "../services/EventDeletionService";

export class EventController {
  constructor(private readonly eventService: EventService,
    private readonly deletionService: EventDeletionService
  ) {}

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

    addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const seats = (req.body as { seats?: unknown } | undefined)?.seats;
      res.status(200).json(await this.eventService.addSeats(String(req.params.id), seats));
    } catch (err) {
      next(err);
    }
  };

    update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const input = parseOrThrow(updateEventSchema, req.body);
      res.status(200).json(await this.eventService.update(String(req.params.id), input));
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.deletionService.delete(String(req.params.id));
      res.status(204).send();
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