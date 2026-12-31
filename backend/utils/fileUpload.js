const path = require('path');
const fs = require('fs');

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.png', '.jpg', '.jpeg', '.pdf'];
const UPLOAD_DIR = path.join(__dirname, '../../data/uploads');

function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_DIR)) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  }
}

function saveUploadedFile(file, userId, term) {
  ensureUploadDir();
  const timestamp = Date.now();
  const extension = path.extname(file.name).toLowerCase();
  const safeUserId = path.basename(userId.toString());
  const safeTerm = path.basename(term.toString());
  const safeName = `${safeUserId}-${safeTerm}-${timestamp}${extension}`;
  const destPath = path.join(UPLOAD_DIR, safeName);

  try {
    fs.writeFileSync(destPath, file.buffer || (file.truncated ? file.buffer : file));
  } catch (err) {
    throw new Error(`Failed to save file: ${err.message}`);
  }
  return destPath;
}

function getFileExtension(filename) {
  return path.extname(filename).toLowerCase();
}

function isAllowedFile(filename) {
  const ext = getFileExtension(filename);
  return ALLOWED_EXTENSIONS.includes(ext);
}

module.exports = {
  saveUploadedFile,
  isAllowedFile,
  getFileExtension,
  ALLOWED_EXTENSIONS,
  UPLOAD_DIR
};