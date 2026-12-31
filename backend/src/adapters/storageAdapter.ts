import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { config } from '../config/env.js';

export interface UploadedFileResult {
  fileUrl: string;
  storageType: 'local' | 's3';
  mimeType: string;
  sizeBytes: number;
}

export class StorageAdapter {
  private localDir: string;

  constructor() {
    const baseDir = process.env.VERCEL ? '/tmp' : process.cwd();
    this.localDir = path.resolve(baseDir, config.storageLocalDir);
    if (!fs.existsSync(this.localDir)) {
      fs.mkdirSync(this.localDir, { recursive: true });
    }
  }

  public async saveFile(
    fileBuffer: Buffer,
    originalName: string,
    mimeType: string
  ): Promise<UploadedFileResult> {
    // Validate file extensions
    const allowedExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.pdf', '.mp4', '.mov'];
    const ext = path.extname(originalName).toLowerCase();
    if (!allowedExtensions.includes(ext)) {
      throw new Error(`Disallowed file extension: ${ext}`);
    }

    if (config.storageProvider === 'local' || !process.env.S3_BUCKET) {
      const uniqueFilename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext}`;
      const filePath = path.join(this.localDir, uniqueFilename);
      await fs.promises.writeFile(filePath, fileBuffer);

      return {
        fileUrl: `/uploads/${uniqueFilename}`,
        storageType: 'local',
        mimeType,
        sizeBytes: fileBuffer.length
      };
    }

    // Extensible for S3 when credentials configured
    throw new Error('S3 object storage provider not configured. Fallback to local storage.');
  }

  public async deleteFile(fileUrl: string): Promise<boolean> {
    try {
      if (fileUrl.startsWith('/uploads/')) {
        const filename = path.basename(fileUrl);
        const filePath = path.join(this.localDir, filename);
        if (fs.existsSync(filePath)) {
          await fs.promises.unlink(filePath);
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  }
}

export const storageAdapter = new StorageAdapter();
