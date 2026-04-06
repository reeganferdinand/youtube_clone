const Joi = require("joi");

const objectId = Joi.string().hex().length(24);

const registerSchema = Joi.object({
  username: Joi.string().min(3).max(30).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  channelName: Joi.string().max(80).optional(),
  avatar: Joi.string().uri().allow("").optional(),
  bio: Joi.string().max(300).allow("").optional()
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required()
});

const updateProfileSchema = Joi.object({
  username: Joi.string().min(3).max(30).optional(),
  avatar: Joi.string().uri().allow("").optional(),
  channelName: Joi.string().max(80).optional(),
  bio: Joi.string().max(300).allow("").optional()
}).min(1);

const uploadVideoSchema = Joi.object({
  title: Joi.string().max(120).required(),
  description: Joi.string().allow("").max(5000).optional(),
  tags: Joi.alternatives().try(Joi.array().items(Joi.string().trim()), Joi.string().allow(""))
});

const updateVideoSchema = Joi.object({
  title: Joi.string().max(120).optional(),
  description: Joi.string().allow("").max(5000).optional(),
  tags: Joi.alternatives().try(Joi.array().items(Joi.string().trim()), Joi.string().allow(""))
}).min(1);

const commentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(1000).required()
});

const mongoIdParamSchema = Joi.object({
  id: objectId.required()
});

const userIdParamSchema = Joi.object({
  userId: objectId.required()
});

const videoQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(10),
  sortBy: Joi.string().valid("latest", "most_viewed").default("latest"),
  search: Joi.string().allow("").optional(),
  tag: Joi.string().allow("").optional()
});

module.exports = {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  uploadVideoSchema,
  updateVideoSchema,
  commentSchema,
  mongoIdParamSchema,
  userIdParamSchema,
  videoQuerySchema
};
