const express = require("express");
const outfitController = require("../controllers/outfitController");
const { authenticate } = require("../middleware/auth");

const router = express.Router();

router.get("/", authenticate, outfitController.getOutfits);
router.post("/", authenticate, outfitController.createOutfit);
router.get("/:id", authenticate, outfitController.getOutfitById);
router.put("/:id", authenticate, outfitController.updateOutfit);
router.delete("/:id", authenticate, outfitController.deleteOutfit);
router.post("/:id/add-to-cart", authenticate, outfitController.addOutfitToCart);

module.exports = router;
