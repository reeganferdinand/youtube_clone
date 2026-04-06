const express = require("express");
const { getWatchHistory } = require("../controllers/history.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.get("/", protect, getWatchHistory);

module.exports = router;
