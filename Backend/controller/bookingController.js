
import mongoose from "mongoose";
import Property from "../models/Property.js";
import Booking from "../models/Booking.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Accepts only "YYYY-MM-DD" and returns a Date at 00:00 UTC, or null if invalid
const parseDateOnly = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return null;
    }

    const date = new Date(value);

    // Rejects impossible dates such as 2026-02-31
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        return null;
    }

    return date;
};

// POST create a booking
export const createBooking = async (req, res, next) => {
    try {
        const { propertyId, checkIn, checkOut } = req.body || {};

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                success: false,
                message: "A valid propertyId is required"
            });
        }

        const checkInDate = parseDateOnly(checkIn);
        const checkOutDate = parseDateOnly(checkOut);

        if (!checkInDate || !checkOutDate) {
            return res.status(400).json({
                success: false,
                message: "checkIn and checkOut must be valid dates in YYYY-MM-DD format"
            });
        }

        const now = new Date();
        const today = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
        );

        if (checkInDate < today) {
            return res.status(400).json({
                success: false,
                message: "Check-in date cannot be in the past"
            });
        }

        if (checkOutDate <= checkInDate) {
            return res.status(400).json({
                success: false,
                message: "Check-out must be after check-in"
            });
        }

        const property = await Property.findById(propertyId);

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found"
            });
        }

        // Nobody can book their own property
        if (property.owner && property.owner.toString() === req.user.userId) {
            return res.status(403).json({
                success: false,
                message: "You cannot book your own property"
            });
        }

        // Double-booking check: look for a confirmed booking that overlaps
        const conflict = await Booking.findOne({
            property: propertyId,
            status: "confirmed",
            checkIn: { $lt: checkOutDate },
            checkOut: { $gt: checkInDate }
        });

        if (conflict) {
            return res.status(409).json({
                success: false,
                message: "Property is not available for the selected dates"
            });
        }

        // The server calculates the price, never the client
        const nights = Math.round((checkOutDate - checkInDate) / MS_PER_DAY);
        const totalPrice = nights * property.pricePerNight;

        const booking = await Booking.create({
            property: property._id,
            guest: req.user.userId,
            checkIn: checkInDate,
            checkOut: checkOutDate,
            totalPrice
        });

        res.status(201).json({
            success: true,
            message: "Booking confirmed",
            booking
        });

    } catch (error) {
        next(error);
    }
};



// GET bookings of the logged-in user
export const getMyBookings = async (req, res, next) => {
    try {
        const bookings = await Booking.find({ guest: req.user.userId })
            .populate("property", "title location pricePerNight")
            .sort({ checkIn: 1 });

        res.status(200).json({
            success: true,
            count: bookings.length,
            bookings
        });

    } catch (error) {
        next(error);
    }
};



// PATCH cancel a booking
export const cancelBooking = async (req, res, next) => {
    try {
        const bookingId = req.params.id;

        if (!mongoose.isValidObjectId(bookingId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID"
            });
        }

        // Only the guest who made the booking can find it here
        const booking = await Booking.findOne({
            _id: bookingId,
            guest: req.user.userId
        });

        if (!booking) {
            return res.status(404).json({
                success: false,
                message: "Booking not found"
            });
        }

        if (booking.status === "cancelled") {
            return res.status(409).json({
                success: false,
                message: "Booking is already cancelled"
            });
        }

        const now = new Date();
        const today = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
        );

        if (booking.checkIn <= today) {
            return res.status(400).json({
                success: false,
                message: "Bookings that have already started cannot be cancelled"
            });
        }

        booking.status = "cancelled";
        await booking.save();

        res.status(200).json({
            success: true,
            message: "Booking cancelled",
            booking
        });

    } catch (error) {
        next(error);
    }
};