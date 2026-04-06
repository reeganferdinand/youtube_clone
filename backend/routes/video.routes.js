const express = require("express");
const {
  deleteVideo,
  getVideoById,
  getVideos,
  likeVideo,
  streamVideo,
  unlikeVideo,
  updateVideo,
  uploadVideo
} = require("../controllers/video.controller");
const { addComment, getCommentsByVideo } = require("../controllers/comment.controller");
const { optionalProtect, protect } = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");
const validate = require("../middlewares/validate.middleware");
const {
  commentSchema,
  mongoIdParamSchema,
  updateVideoSchema,
  uploadVideoSchema,
  videoQuerySchema
} = require("../utils/validators");

const router = express.Router();

router.get("/", optionalProtect, validate(videoQuerySchema, "query"), getVideos);
router.post(
  "/",
  protect,
  upload.fields([
    { name: "video", maxCount: 1 },
    { name: "thumbnail", maxCount: 1 }
  ]),
  validate(uploadVideoSchema),
  uploadVideo
);
router.get("/:id", optionalProtect, validate(mongoIdParamSchema, "params"), getVideoById);
router.put("/:id", protect, validate(mongoIdParamSchema, "params"), validate(updateVideoSchema), updateVideo);
router.delete("/:id", protect, validate(mongoIdParamSchema, "params"), deleteVideo);
router.get("/:id/stream", optionalProtect, validate(mongoIdParamSchema, "params"), streamVideo);
router.post("/:id/like", protect, validate(mongoIdParamSchema, "params"), likeVideo);
router.delete("/:id/like", protect, validate(mongoIdParamSchema, "params"), unlikeVideo);
router.get("/:id/comments", validate(mongoIdParamSchema, "params"), getCommentsByVideo);
router.post("/:id/comments", protect, validate(mongoIdParamSchema, "params"), validate(commentSchema), addComment);

module.exports = router;
