import { fileURLToPath } from 'node:url';
import multer from 'multer';

export const documentDirectory = fileURLToPath(new URL('../../uploads/exhibitor-documents/', import.meta.url));

const upload = multer({
    dest: documentDirectory,
    limits: { fileSize: 10 * 1024 * 1024, fields: 3 }
}).single('document');

export default function uploadSupportingDocument(req, res, next) {
    upload(req, res, (error) => {
        if (error instanceof multer.MulterError) {
            if (error.code === 'LIMIT_FILE_SIZE') {
                return res.status(413).json({ message: 'Supporting document must be 10 MB or smaller.' });
            }
            return res.status(400).json({ message: 'Upload one supporting document.' });
        }

        next(error);
    });
}
