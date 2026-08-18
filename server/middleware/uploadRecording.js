const multer = require('multer');
const path = require('path');
const fs = require('fs');

const dest = path.join(__dirname, '..', 'uploads', 'recordings');
fs.mkdirSync(dest, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, dest),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    cb(null, `match-${req.params.id}-${Date.now()}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (/^video\//.test(file.mimetype)) cb(null, true);
  else cb(new Error('Only video files are allowed'));
};

// Match recordings can be long — allow up to 2GB.
module.exports = multer({ storage, fileFilter, limits: { fileSize: 2 * 1024 * 1024 * 1024 } });
