const express = require("express");
const router = express.Router();
const analyticsController = require("../controllers/analyticsController");
const { authenticate, requireRole } = require("../middleware/auth");

router.post("/ar-event", authenticate, analyticsController.postArEvent);
router.get(
  "/ar-summary",
  authenticate,
  requireRole("admin", "ar_3d_developer"),
  analyticsController.getArSummary
);

module.exports = router;
