const Comment = require("../models/comment.model");
const Video = require("../models/video.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");

const addComment = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);

  if (!video) {
    throw new ApiError(404, "Video not found.");
  }

  const comment = await Comment.create({
    user: req.user._id,
    video: req.params.id,
    text: req.body.text
  });

  const populatedComment = await Comment.findById(comment._id).populate(
    "user",
    "username avatar channelName"
  );

  res.status(201).json({
    success: true,
    message: "Comment added successfully.",
    data: {
      comment: populatedComment
    }
  });
});

const getCommentsByVideo = asyncHandler(async (req, res) => {
  const comments = await Comment.find({ video: req.params.id })
    .populate("user", "username avatar channelName")
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: {
      comments
    }
  });
});

const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    throw new ApiError(404, "Comment not found.");
  }

  if (comment.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not allowed to delete this comment.");
  }

  await Comment.findByIdAndDelete(comment._id);

  res.status(200).json({
    success: true,
    message: "Comment deleted successfully."
  });
});

module.exports = {
  addComment,
  getCommentsByVideo,
  deleteComment
};
