
import express from "express";

import checkAuth from "../middleware/checkAuth.js";

import {
    addReview,
    getPropertyReviews,
    updateReview,
    deleteReview
} from "../controller/reviewController.js";

const router = express.Router();

// Anyone can view property reviews
router.get("/:propertyId", getPropertyReviews);

// Only authenticated guests can submit reviews
router.post("/:propertyId", checkAuth, addReview);

// Guests can edit their own reviews
router.put("/:reviewId", checkAuth, updateReview);

// Guests can delete their own reviews
router.delete("/:reviewId", checkAuth, deleteReview);

export default router;
