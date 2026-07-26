const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadRoot = path.resolve(__dirname, '../../public/uploads');

fs.mkdirSync(uploadRoot, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadRoot);
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname || '').toLowerCase();
    const safeBaseName = path
      .basename(file.originalname || 'upload', extension)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'upload';

    callback(null, `${Date.now()}-${safeBaseName}${extension}`);
  },
});

const imageFileFilter = (_req, file, callback) => {
  if (!file.mimetype?.startsWith('image/')) {
    return callback(new Error('Only image uploads are allowed'));
  }

  callback(null, true);
};

const imageUpload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: imageFileFilter,
});

const modelFileFilter = (_req, file, callback) => {
  const extension = path.extname(file.originalname || "").toLowerCase();
  const allowedExtensions = new Set([".glb", ".gltf"]);
  const allowedMimeTypes = new Set([
    "model/gltf-binary",
    "model/gltf+json",
    "application/octet-stream",
    "application/gltf-buffer",
    "application/json",
  ]);

  if (!allowedExtensions.has(extension)) {
    return callback(new Error("Only .glb and .gltf model uploads are allowed"));
  }

  if (file.mimetype && !allowedMimeTypes.has(file.mimetype)) {
    return callback(new Error("Unsupported 3D model file type"));
  }

  callback(null, true);
};

const modelUpload = multer({
  storage,
  limits: {
    fileSize: 20 * 1024 * 1024,
  },
  fileFilter: modelFileFilter,
});

module.exports = {
  imageUpload,
  modelUpload,
  uploadRoot,
};
