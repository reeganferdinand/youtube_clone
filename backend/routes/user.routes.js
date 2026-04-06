const express = require("express");
const {
  getUserProfile,
  subscribeToChannel,
  unsubscribeFromChannel,
  updateProfile
} = require("../controllers/user.controller");
const { optionalProtect, protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const { updateProfileSchema, userIdParamSchema } = require("../utils/validators");

const router = express.Router();

router.put("/me", protect, validate(updateProfileSchema), updateProfile);
router.get("/:userId", optionalProtect, validate(userIdParamSchema, "params"), getUserProfile);
router.post(
  "/:userId/subscribe",
  protect,
  validate(userIdParamSchema, "params"),
  subscribeToChannel
);
router.delete(
  "/:userId/subscribe",
  protect,
  validate(userIdParamSchema, "params"),
  unsubscribeFromChannel
);

module.exports = router;
