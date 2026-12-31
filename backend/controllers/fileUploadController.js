const { saveUploadedFile, isAllowedFile } = require('../utils/fileUpload');

async function handleUpload(req, res) {
  try {
    const userId = req.user?.id || 'anonymous';
    const { term, requestId, round } = req.body;

    if (!req.files || !req.files.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const file = req.files.file;
    if (!isAllowedFile(file.name)) {
      return res.status(400).json({ error: `File type not allowed. Allowed: .txt, .md, .png, .jpg, .jpeg, .pdf` });
    }

    const filePath = saveUploadedFile(file, userId, term || 'attachment');

    res.json({
      message: 'File uploaded successfully',
      filePath,
      filename: file.name,
      size: file.size,
      term: term || null,
      requestId: requestId || null,
      round: round || null
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = { handleUpload };