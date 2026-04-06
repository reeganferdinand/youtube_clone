const User = require("../models/user.model");
const Subscription = require("../models/subscription.model");
const asyncHandler = require("../utils/asyncHandler");
const ApiError = require("../utils/apiError");
const generateToken = require("../utils/generateToken");

const sanitizeUser = async (userId) => {
  const [user, subscriberCount] = await Promise.all([
    User.findById(userId).select("-password"),
    Subscription.countDocuments({ channel: userId })
  ]);

  return {
    ...user.toObject(),
    subscriberCount
  };
};

const registerUser = asyncHandler(async (req, res) => {
  const { username, email, password, channelName, avatar, bio } = req.body;

  const existingUser = await User.findOne({
    $or: [{ email }, { username }]
  });

  if (existingUser) {
    throw new ApiError(409, "User with this email or username already exists.");
  }

  const user = await User.create({
    username,
    email,
    password,
    channelName,
    avatar,
    bio
  });

  res.status(201).json({
    success: true,
    message: "User registered successfully.",
    data: {
      token: generateToken(user._id),
      user: await sanitizeUser(user._id)
    }
  });
});

const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });

  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, "Invalid email or password.");
  }

  res.status(200).json({
    success: true,
    message: "Login successful.",
    data: {
      token: generateToken(user._id),
      user: await sanitizeUser(user._id)
    }
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      user: await sanitizeUser(req.user._id)
    }
  });
});

module.exports = {
  registerUser,
  loginUser,
  getMe
};
