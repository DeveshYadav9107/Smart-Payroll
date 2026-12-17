import { Router } from 'express';
import { uploadLogoMemory } from '../../middlewares/upload.middleware.js';
import { validate } from '../../middlewares/validate.middleware.js';
import {
  getSchoolProfileController,
  uploadSchoolLogoController,
  upsertSchoolProfileController,
} from './school.controller.js';
import { upsertSchoolProfileSchema } from './school.schema.js';

const router = Router();

router.get('/', getSchoolProfileController);
router.put('/', validate(upsertSchoolProfileSchema), upsertSchoolProfileController);
router.post('/logo', uploadLogoMemory.single('logo'), uploadSchoolLogoController);

export default router;
