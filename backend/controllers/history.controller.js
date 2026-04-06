const History = require("../models/history.model");
const asyncHandler = require("../utils/asyncHandler");

const getWatchHistory = asyncHandler(async (req, res) => {
  const history = await History.find({ user: req.user._id })
    .populate({
      path: "video",
      populate: {
        path: "owner",
        select: "username avatar channelName"
      }
    })
    .sort({ watchedAt: -1 });

  res.status(200).json({
    success: true,
    data: {
      history
    }
  });
});

module.exports = {
  getWatchHistory
};
