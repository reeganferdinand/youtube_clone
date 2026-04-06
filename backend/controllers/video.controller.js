const Comment = require("../models/comment.model");
const History = require("../models/history.model");
const Like = require("../models/like.model");
const Video = require("../models/video.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const { uploadBufferToCloudinary } = require("../utils/cloudinary");

const parseTags = (tags) => {
  if (!tags) {
    return [];
  }

  if (Array.isArray(tags)) {
    return tags.map((tag) => tag.trim()).filter(Boolean);
  }

  return tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
};

const buildVideoResponse = async (video, currentUserId) => {
  const [likeCount, commentCount, likedByMe] = await Promise.all([
    Like.countDocuments({ video: video._id }),
    Comment.countDocuments({ video: video._id }),
    currentUserId ? Like.exists({ video: video._id, user: currentUserId }) : Promise.resolve(false)
  ]);

  return {
    ...video.toObject(),
    likeCount,
    commentCount,
    likedByMe: Boolean(likedByMe)
  };
};

const uploadVideo = asyncHandler(async (req, res) => {
  const { title, description, tags } = req.body;

  if (!req.files || !req.files.video || !req.files.thumbnail) {
    throw new ApiError(400, "Both video and thumbnail files are required.");
  }

  const [videoUpload, thumbnailUpload] = await Promise.all([
    uploadBufferToCloudinary(req.files.video[0].buffer, "youtube-clone/videos", "video"),
    uploadBufferToCloudinary(req.files.thumbnail[0].buffer, "youtube-clone/thumbnails", "image")
  ]);

  const video = await Video.create({
    title,
    description,
    tags: parseTags(tags),
    videoUrl: videoUpload.secure_url,
    thumbnail: thumbnailUpload.secure_url,
    owner: req.user._id
  });

  const populatedVideo = await Video.findById(video._id).populate("owner", "username avatar channelName");

  res.status(201).json({
    success: true,
    message: "Video uploaded successfully.",
    data: {
      video: await buildVideoResponse(populatedVideo, req.user._id)
    }
  });
});

const getVideos = asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 10);
  const skip = (page - 1) * limit;
  const sortBy = req.query.sortBy || "latest";
  const search = req.query.search;
  const tag = req.query.tag;

  const filter = {};

  if (search) {
    filter.$or = [
      { $text: { $search: search } },
      { title: { $regex: search, $options: "i" } }
    ];
  }

  if (tag) {
    filter.tags = { $regex: `^${tag}$`, $options: "i" };
  }

  const sort = sortBy === "most_viewed" ? { views: -1, createdAt: -1 } : { createdAt: -1 };

  const [videos, total] = await Promise.all([
    Video.find(filter)
      .populate("owner", "username avatar channelName")
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Video.countDocuments(filter)
  ]);

  const enrichedVideos = await Promise.all(
    videos.map((video) => buildVideoResponse(video, req.user?._id))
  );

  res.status(200).json({
    success: true,
    data: {
      videos: enrichedVideos,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  });
});

const getVideoById = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id).populate(
    "owner",
    "username avatar channelName"
  );

  if (!video) {
    throw new ApiError(404, "Video not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      video: await buildVideoResponse(video, req.user?._id)
    }
  });
});

const updateVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);

  if (!video) {
    throw new ApiError(404, "Video not found.");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not allowed to update this video.");
  }

  if (req.body.title !== undefined) {
    video.title = req.body.title;
  }

  if (req.body.description !== undefined) {
    video.description = req.body.description;
  }

  if (req.body.tags !== undefined) {
    video.tags = parseTags(req.body.tags);
  }

  await video.save();

  const populatedVideo = await Video.findById(video._id).populate("owner", "username avatar channelName");

  res.status(200).json({
    success: true,
    message: "Video updated successfully.",
    data: {
      video: await buildVideoResponse(populatedVideo, req.user._id)
    }
  });
});

const deleteVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);

  if (!video) {
    throw new ApiError(404, "Video not found.");
  }

  if (video.owner.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "You are not allowed to delete this video.");
  }

  await Promise.all([
    Video.findByIdAndDelete(video._id),
    Comment.deleteMany({ video: video._id }),
    Like.deleteMany({ video: video._id }),
    History.deleteMany({ video: video._id })
  ]);

  res.status(200).json({
    success: true,
    message: "Video deleted successfully."
  });
});

const streamVideo = asyncHandler(async (req, res) => {
  const video = await Video.findByIdAndUpdate(
    req.params.id,
    { $inc: { views: 1 } },
    { new: true }
  ).populate("owner", "username avatar channelName");

  if (!video) {
    throw new ApiError(404, "Video not found.");
  }

  if (req.user) {
    await History.findOneAndUpdate(
      { user: req.user._id, video: video._id },
      { user: req.user._id, video: video._id, watchedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
  }

  res.status(200).json({
    success: true,
    data: {
      streamUrl: video.videoUrl,
      video: await buildVideoResponse(video, req.user?._id)
    }
  });
});

const likeVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);

  if (!video) {
    throw new ApiError(404, "Video not found.");
  }

  await Like.findOneAndUpdate(
    { user: req.user._id, video: video._id },
    { user: req.user._id, video: video._id },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const likeCount = await Like.countDocuments({ video: video._id });

  res.status(200).json({
    success: true,
    message: "Video liked successfully.",
    data: {
      likeCount
    }
  });
});

const unlikeVideo = asyncHandler(async (req, res) => {
  await Like.findOneAndDelete({
    user: req.user._id,
    video: req.params.id
  });

  const likeCount = await Like.countDocuments({ video: req.params.id });

  res.status(200).json({
    success: true,
    message: "Like removed successfully.",
    data: {
      likeCount
    }
  });
});

module.exports = {
  uploadVideo,
  getVideos,
  getVideoById,
  updateVideo,
  deleteVideo,
  streamVideo,
  likeVideo,
  unlikeVideo
};
