import express from 'express';
import path from 'path';
import fs from 'fs';
import prisma from '../utils/prisma.js';
import { authenticate } from '../middleware/auth.js';
import { upload, UPLOAD_ROOT } from '../middleware/upload.js';
import { HttpError } from '../middleware/errorHandler.js';
import { logAudit } from '../utils/audit.js';

const router = express.Router();

// Upload attachments for an activity or deliverable
router.post('/upload', authenticate, upload.array('files', 5), async (req, res, next) => {
  try {
    const activityId = req.body.activityId ? Number(req.body.activityId) : null;
    const deliverableId = req.body.deliverableId ? Number(req.body.deliverableId) : null;

    if (!activityId && !deliverableId) {
      throw new HttpError(400, 'Either activityId or deliverableId is required');
    }

    if (activityId) {
      const activity = await prisma.activity.findUnique({ where: { id: activityId } });
      if (!activity) throw new HttpError(404, 'Activity not found');
      if (req.user.role === 'INTERN' && activity.internId !== req.user.id) {
        throw new HttpError(403, 'Not authorised to attach files to this activity');
      }
    }

    if (deliverableId) {
      const deliverable = await prisma.deliverable.findUnique({ where: { id: deliverableId } });
      if (!deliverable) throw new HttpError(404, 'Deliverable not found');
      if (req.user.role === 'INTERN' && deliverable.internId !== req.user.id) {
        throw new HttpError(403, 'Not authorised to attach files to this deliverable');
      }
    }

    const files = req.files || [];
    if (files.length === 0) {
      throw new HttpError(400, 'No files were uploaded');
    }

    const created = await Promise.all(
      files.map((f) =>
        prisma.attachment.create({
          data: {
            uploadedById: req.user.id,
            activityId,
            deliverableId,
            originalName: f.originalname,
            storedName: f.filename,
            mimeType: f.mimetype,
            sizeBytes: f.size
          }
        })
      )
    );

    await logAudit({
      userId: req.user.id,
      action: 'CREATE',
      entityType: 'Attachment',
      entityId: created[0].id,
      summary: `Uploaded ${created.length} file(s)`
    });

    res.status(201).json({ attachments: created });
  } catch (err) {
    next(err);
  }
});

// Download attachment securely
router.get('/:id/download', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const attachment = await prisma.attachment.findUnique({
      where: { id },
      include: {
        activity: { select: { internId: true } },
        deliverable: { select: { internId: true } }
      }
    });

    if (!attachment) {
      throw new HttpError(404, 'Attachment not found');
    }

    if (req.user.role === 'INTERN') {
      const ownerId =
        attachment.activity?.internId ||
        attachment.deliverable?.internId ||
        attachment.uploadedById;
      if (ownerId !== req.user.id) {
        throw new HttpError(403, 'You do not have permission to download this file');
      }
    }

    const safeFilePath = path.resolve(UPLOAD_ROOT, path.basename(attachment.storedName));
    if (!safeFilePath.startsWith(UPLOAD_ROOT) || !fs.existsSync(safeFilePath)) {
      throw new HttpError(404, 'File not found on disk');
    }

    res.download(safeFilePath, attachment.originalName);
  } catch (err) {
    next(err);
  }
});

// Delete attachment
router.delete('/:id', authenticate, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const attachment = await prisma.attachment.findUnique({ where: { id } });
    if (!attachment) {
      throw new HttpError(404, 'Attachment not found');
    }

    if (req.user.role === 'INTERN' && attachment.uploadedById !== req.user.id) {
      throw new HttpError(403, 'You can only delete your own attachments');
    }

    const safeFilePath = path.resolve(UPLOAD_ROOT, path.basename(attachment.storedName));
    if (safeFilePath.startsWith(UPLOAD_ROOT) && fs.existsSync(safeFilePath)) {
      fs.unlinkSync(safeFilePath);
    }

    await prisma.attachment.delete({ where: { id } });
    res.json({ message: 'Attachment deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
