const multer = require("multer");
const ApiError = require("../utils/apiError");

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = {
    video: ["video/mp4", "video/webm", "video/quicktime"],
    image: ["image/jpeg", "image/png", "image/webp"]
  };

  if (
    (file.fieldname === "video" && allowedMimeTypes.video.includes(file.mimetype)) ||
    (file.fieldname === "thumbnail" && allowedMimeTypes.image.includes(file.mimetype))
  ) {
    return cb(null, true);
  }

  cb(new ApiError(400, `Unsupported file type for ${file.fieldname}.`));
};

const upload = multer({
  storage,
  limits: {
    fileSize: 1024 * 1024 * 200
  },
  fileFilter
});

module.exports = upload;
