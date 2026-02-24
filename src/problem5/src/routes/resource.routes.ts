import { Router } from 'express';
import { resourceController } from '../controllers/resource.controller';
import { validateDTO } from '../middlewares/validate.middleware';
import { CreateResourceDTO, UpdateResourceDTO } from '../dtos/resource.dto';

const router = Router();

router.post('/', validateDTO(CreateResourceDTO), (req, res, next) => resourceController.create(req, res, next));
router.get('/', (req, res, next) => resourceController.findAll(req, res, next));
router.get('/:id', (req, res, next) => resourceController.findById(req, res, next));
router.put('/:id', validateDTO(UpdateResourceDTO), (req, res, next) => resourceController.update(req, res, next));
router.delete('/:id', (req, res, next) => resourceController.delete(req, res, next));

export default router;
