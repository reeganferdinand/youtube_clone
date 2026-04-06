const express = require("express");
const { deleteComment } = require("../controllers/comment.controller");
const { protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const { mongoIdParamSchema } = require("../utils/validators");

const router = express.Router();

router.delete("/:id", protect, validate(mongoIdParamSchema, "params"), deleteComment);

module.exports = router;
