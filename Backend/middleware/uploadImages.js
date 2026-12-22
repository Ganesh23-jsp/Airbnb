import multer from "multer";
import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

// Backend/uploads (outside Git, see .gitignore)
export const UPLOAD_DIR = path.join(currentDir, "..", "uploads");

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per photo
const MAX_FILES = 5;

// Photos are first held in memory, so nothing touches the disk until we have
// checked what the file really is and who is allowed to upload it.
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE, files: MAX_FILES }
});

// Looks at the first bytes of the file, not at the name or type the client claims
const detectImageType = (buffer) => {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
        return "jpg";
    }

    const pngStart = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

    if (buffer.length >= 8 && buffer.subarray(0, 8).equals(pngStart)) {
        return "png";
    }

    if (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP"
    ) {
        return "webp";
    }

    return null;
};

// Middleware: reads up to 5 files from the "photos" field and checks each one.
// On success it sets req.imageFiles = [{ buffer, extension }, ...]
export const parseImages = (req, res, next) => {
    upload.array("photos", MAX_FILES)(req, res, (error) => {
        if (error) {
            if (error instanceof multer.MulterError) {
                const messages = {
                    LIMIT_FILE_SIZE: "Each photo must be 5 MB or smaller",
                    LIMIT_FILE_COUNT: `You can upload at most ${MAX_FILES} photos at a time`,
                    LIMIT_UNEXPECTED_FILE: `Send up to ${MAX_FILES} photos in the "photos" field`
                };

                return res.status(400).json({
                    success: false,
                    message: messages[error.code] || "Invalid upload"
                });
            }

            return next(error);
        }

        const files = req.files || [];

        if (files.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Please attach at least one photo"
            });
        }

        const checked = [];

        for (const file of files) {
            const extension = detectImageType(file.buffer);

            if (!extension) {
                return res.status(400).json({
                    success: false,
                    message: "Only JPEG, PNG and WebP images are allowed"
                });
            }

            checked.push({ buffer: file.buffer, extension });
        }

        req.imageFiles = checked;
        next();
    });
};

// Writes the checked files to disk with random names. Returns their web paths,
// for example ["/uploads/3f2a....jpg"].
export const saveImages = async (files) => {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    const savedNames = [];

    try {
        for (const file of files) {
            const name = `${crypto.randomUUID()}.${file.extension}`;
            await fs.writeFile(path.join(UPLOAD_DIR, name), file.buffer);
            savedNames.push(name);
        }
    } catch (error) {
        // Do not leave half an upload behind
        await Promise.all(
            savedNames.map((name) => fs.rm(path.join(UPLOAD_DIR, name), { force: true }))
        );

        throw error;
    }

    return savedNames.map((name) => `/uploads/${name}`);
};