const path = require('path');
const fs = require('fs');

function getUploadedFile(req, res) {
  try {
    const filename = req.params.filename;
    const uploadPath = path.join(__dirname, '../../uploads', filename);

    if (!fs.existsSync(uploadPath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    const ext = getFileExtension(filename);
    let contentType = 'text/plain';
    if (ext === '.png') contentType = 'image/png';
    if (ext === '.jpg' || ext === '.jpeg') contentType = 'image/jpeg';
    if (ext === '.pdf') contentType = 'application/pdf';
    if (ext === '.txt' || ext === '.md') contentType = 'text/plain';

    res.sendFile(uploadPath, {
      headers: { 'Content-Type': contentType }
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to retrieve file' });
  }
}

function getFileExtension(filename) {
  return path.extname(filename).toLowerCase();
}

module.exports = {
  getUploadedFile
};