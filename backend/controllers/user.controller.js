const User = require("../models/user.model");
const Subscription = require("../models/subscription.model");
const Video = require("../models/video.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");

const getUserProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.userId).select("-password");

  if (!user) {
    throw new ApiError(404, "User not found.");
  }

  const [subscriberCount, videoCount, isSubscribed] = await Promise.all([
    Subscription.countDocuments({ channel: user._id }),
    Video.countDocuments({ owner: user._id }),
    req.user
      ? Subscription.exists({ subscriber: req.user._id, channel: user._id })
      : Promise.resolve(false)
  ]);

  res.status(200).json({
    success: true,
    data: {
      user,
      stats: {
        subscriberCount,
        videoCount,
        isSubscribed: Boolean(isSubscribed)
      }
    }
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const updates = req.body;

  if (updates.username) {
    const existingUsername = await User.findOne({
      username: updates.username,
      _id: { $ne: req.user._id }
    });

    if (existingUsername) {
      throw new ApiError(409, "Username is already taken.");
    }
  }

  const updatedUser = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true
  }).select("-password");

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: {
      user: updatedUser
    }
  });
});

const subscribeToChannel = asyncHandler(async (req, res) => {
  const channelId = req.params.userId;

  if (req.user._id.toString() === channelId) {
    throw new ApiError(400, "You cannot subscribe to your own channel.");
  }

  const channel = await User.findById(channelId);

  if (!channel) {
    throw new ApiError(404, "Channel not found.");
  }

  await Subscription.findOneAndUpdate(
    { subscriber: req.user._id, channel: channelId },
    { subscriber: req.user._id, channel: channelId },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  const subscriberCount = await Subscription.countDocuments({ channel: channelId });

  res.status(200).json({
    success: true,
    message: "Subscribed successfully.",
    data: {
      subscriberCount
    }
  });
});

const unsubscribeFromChannel = asyncHandler(async (req, res) => {
  const channelId = req.params.userId;

  await Subscription.findOneAndDelete({
    subscriber: req.user._id,
    channel: channelId
  });

  const subscriberCount = await Subscription.countDocuments({ channel: channelId });

  res.status(200).json({
    success: true,
    message: "Unsubscribed successfully.",
    data: {
      subscriberCount
    }
  });
});

module.exports = {
  getUserProfile,
  updateProfile,
  subscribeToChannel,
  unsubscribeFromChannel
};
