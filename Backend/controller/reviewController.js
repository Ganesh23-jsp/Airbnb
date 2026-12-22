
import mongoose from "mongoose";
import Review from "../models/Review.js";
import Booking from "../models/Booking.js";

// POST - Add a review for a completed booking
export const addReview = async (req, res, next) => {
    try {
        const { bookingId, rating, comment } = req.body;
        const { propertyId } = req.params;

        if (
            !mongoose.isValidObjectId(propertyId) ||
            !mongoose.isValidObjectId(bookingId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid property or booking ID"
            });
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        if (
            typeof comment !== "string" ||
            comment.trim().length < 5 ||
            comment.trim().length > 1000
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment must contain 5 to 1000 characters"
            });
        }

        const now = new Date();
        const today = new Date(
            Date.UTC(
                now.getUTCFullYear(),
                now.getUTCMonth(),
                now.getUTCDate()
            )
        );

        const booking = await Booking.findOne({
            _id: bookingId,
            property: propertyId,
            guest: req.user.userId,
            status: "confirmed",
            checkOut: { $lt: today }
        });

        if (!booking) {
            return res.status(403).json({
                success: false,
                message: "Only guests with completed confirmed bookings can review this property"
            });
        }

        const existingReview = await Review.findOne({
            booking: bookingId
        });

        if (existingReview) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this booking"
            });
        }

        const review = await Review.create({
            property: propertyId,
            guest: req.user.userId,
            booking: bookingId,
            rating,
            comment: comment.trim()
        });

        res.status(201).json({
            success: true,
            message: "Review submitted successfully",
            review
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "You have already reviewed this booking"
            });
        }

        next(error);
    }
};


// GET - Get all reviews for a property
export const getPropertyReviews = async (req, res, next) => {
    try {
        const { propertyId } = req.params;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID"
            });
        }

        const reviews = await Review.find({
            property: propertyId
        })
            .populate("guest", "name")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            totalReviews: reviews.length,
            reviews
        });

    } catch (error) {
        next(error);
    }
};


// PUT - Update own review
export const updateReview = async (req, res, next) => {
    try {
        const { reviewId } = req.params;
        const { rating, comment } = req.body;

        if (!mongoose.isValidObjectId(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID"
            });
        }

        if (rating === undefined && comment === undefined) {
            return res.status(400).json({
                success: false,
                message: "Provide a rating or comment to update"
            });
        }

        if (
            rating !== undefined &&
            (!Number.isInteger(rating) || rating < 1 || rating > 5)
        ) {
            return res.status(400).json({
                success: false,
                message: "Rating must be between 1 and 5"
            });
        }

        if (
            comment !== undefined &&
            (
                typeof comment !== "string" ||
                comment.trim().length < 5 ||
                comment.trim().length > 1000
            )
        ) {
            return res.status(400).json({
                success: false,
                message: "Comment must contain 5 to 1000 characters"
            });
        }

        const review = await Review.findOne({
            _id: reviewId,
            guest: req.user.userId
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found or you are not authorized"
            });
        }

        if (rating !== undefined) {
            review.rating = rating;
        }

        if (comment !== undefined) {
            review.comment = comment.trim();
        }

        await review.save();

        res.status(200).json({
            success: true,
            message: "Review updated successfully",
            review
        });

    } catch (error) {
        next(error);
    }
};


// DELETE - Delete own review
export const deleteReview = async (req, res, next) => {
    try {
        const { reviewId } = req.params;

        if (!mongoose.isValidObjectId(reviewId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid review ID"
            });
        }

        const review = await Review.findOne({
            _id: reviewId,
            guest: req.user.userId
        });

        if (!review) {
            return res.status(404).json({
                success: false,
                message: "Review not found or you are not authorized"
            });
        }

        await review.deleteOne();

        res.status(200).json({
            success: true,
            message: "Review deleted successfully"
        });

    } catch (error) {
        next(error);
    }
};
