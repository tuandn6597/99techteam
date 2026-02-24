import { Request, Response, NextFunction } from 'express';
import { resourceService } from '../services/resource.service';
import { AppError } from '../middlewares/error.middleware';

export class ResourceController {
  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const resource = await resourceService.create(req.body);
      res.status(201).json(resource);
    } catch (err) {
      next(err);
    }
  }

  async findAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, status, limit, offset } = req.query;
      const resources = await resourceService.findAll({
        name: name as string,
        status: status as string,
        limit: limit ? Number(limit) : undefined,
        offset: offset ? Number(offset) : undefined,
      });
      res.json(resources);
    } catch (err) {
      next(err);
    }
  }

  async findById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const resource = await resourceService.findById(req.params.id);
      if (!resource) {
        throw new AppError(404, 'Resource not found');
      }
      res.json(resource);
    } catch (err) {
      next(err);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const resource = await resourceService.update(req.params.id, req.body);
      if (!resource) {
        throw new AppError(404, 'Resource not found');
      }
      res.json(resource);
    } catch (err) {
      next(err);
    }
  }

  async delete(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const resource = await resourceService.delete(req.params.id);
      if (!resource) {
        throw new AppError(404, 'Resource not found');
      }
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
}

export const resourceController = new ResourceController();
