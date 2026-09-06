import { Request, Response, NextFunction } from 'express';
import { createError } from '../../middleware/errorHandler';
import { cloudinaryEnabled } from '../../config/env';

/**
 * POST /api/admin/upload/image
 * Receives a file (multipart/form-data) under the field "image"
 * Returns the URL of the uploaded image
 */
export async function uploadImageEndpoint(req: Request, res: Response, next: NextFunction) {
  try {
    if (!req.file) {
      throw createError('No file uploaded', 400);
    }

    let url = '';

    if (cloudinaryEnabled) {
      // Cloudinary multer storage sets the path to the remote URL
      url = req.file.path;
    } else {
      // Local fallback sets filename, we need to construct the URL
      // Use req.protocol and req.get('host') to build absolute URL, or just return relative
      url = `/uploads/${req.file.filename}`;
    }

    res.json({ url });
  } catch (err) {
    next(err);
  }
}
