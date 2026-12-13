import mongoose from "mongoose";
import Property from "../models/Property.js";
import Booking from "../models/Booking.js";
import BookingNight from "../models/BookingNight.js";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Returns one Date per night of the stay (check-out day is not a night)
const buildNights = (checkIn, checkOut) => {
    const nights = [];

    for (let t = checkIn.getTime(); t < checkOut.getTime(); t += MS_PER_DAY) {
        nights.push(new Date(t));
    }

    return nights;
};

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

        // Lock every night. The unique index refuses a night that is already taken.
        try {
            await BookingNight.insertMany(
                buildNights(checkInDate, checkOutDate).map((date) => ({
                    property: property._id,
                    booking: booking._id,
                    date
                }))
            );
        } catch (lockError) {
            // Undo this request's own work
            await BookingNight.deleteMany({ booking: booking._id });
            await Booking.deleteOne({ _id: booking._id });

            if (lockError.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Property is not available for the selected dates"
                });
            }

            throw lockError;
        }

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

        // Release the nights so other guests can book these dates again
        await BookingNight.deleteMany({ booking: booking._id });

        res.status(200).json({
            success: true,
            message: "Booking cancelled",
            booking
        });

    } catch (error) {
        next(error);
    }
};

// GET bookings made on the logged-in host's own properties
export const getHostBookings = async (req, res, next) => {
    try {
        const myProperties = await Property.find({ owner: req.user.userId }).select("_id");
        const propertyIds = myProperties.map((p) => p._id);

        const bookings = await Booking.find({ property: { $in: propertyIds } })
            .populate("property", "title location pricePerNight")
            .populate("guest", "name email")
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

// PATCH extend a booking (new check-out date)
export const extendBooking = async (req, res, next) => {
    try {
        const bookingId = req.params.id;

        if (!mongoose.isValidObjectId(bookingId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid booking ID"
            });
        }

        const newCheckOut = parseDateOnly((req.body || {}).newCheckOut);

        if (!newCheckOut) {
            return res.status(400).json({
                success: false,
                message: "newCheckOut must be a valid date in YYYY-MM-DD format"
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

        if (booking.status !== "confirmed") {
            return res.status(409).json({
                success: false,
                message: "Only confirmed bookings can be extended"
            });
        }

        const now = new Date();
        const today = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
        );

        if (booking.checkOut <= today) {
            return res.status(400).json({
                success: false,
                message: "This stay has already ended"
            });
        }

        if (newCheckOut <= booking.checkOut) {
            return res.status(400).json({
                success: false,
                message: "New check-out must be after the current check-out"
            });
        }

        const property = await Property.findById(booking.property);

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property no longer exists"
            });
        }

        // Only the extra nights (current check-out to new check-out) must be free.
        // _id: { $ne: ... } stops this booking from clashing with itself.
        const conflict = await Booking.findOne({
            _id: { $ne: booking._id },
            property: booking.property,
            status: "confirmed",
            checkIn: { $lt: newCheckOut },
            checkOut: { $gt: booking.checkOut }
        });

        if (conflict) {
            return res.status(409).json({
                success: false,
                message: "Property is not available for the extra nights"
            });
        }

        const oldCheckOut = booking.checkOut;
        const extraNights = Math.round((newCheckOut - oldCheckOut) / MS_PER_DAY);

        // Lock the extra nights first. The unique index refuses a night already taken.
        try {
            await BookingNight.insertMany(
                buildNights(oldCheckOut, newCheckOut).map((date) => ({
                    property: booking.property,
                    booking: booking._id,
                    date
                }))
            );
        } catch (lockError) {
            // Release only the extra nights this request may have locked
            await BookingNight.deleteMany({
                booking: booking._id,
                date: { $gte: oldCheckOut }
            });

            if (lockError.code === 11000) {
                return res.status(409).json({
                    success: false,
                    message: "Property is not available for the extra nights"
                });
            }

            throw lockError;
        }

        try {
            booking.totalPrice += extraNights * property.pricePerNight;
            booking.checkOut = newCheckOut;
            await booking.save();
        } catch (saveError) {
            // The booking was not updated, so release the nights we just locked
            await BookingNight.deleteMany({
                booking: booking._id,
                date: { $gte: oldCheckOut }
            });

            throw saveError;
        }

        res.status(200).json({
            success: true,
            message: "Booking extended",
            booking
        });

    } catch (error) {
        next(error);
    }
};

// GET booked date ranges of a property (public, dates only)
export const getPropertyAvailability = async (req, res, next) => {
    try {
        const propertyId = req.params.id;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID"
            });
        }

        const property = await Property.findById(propertyId).select("_id");

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found"
            });
        }

        const now = new Date();
        const today = new Date(
            Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
        );

        const bookedRanges = await Booking.find({
            property: propertyId,
            status: "confirmed",
            checkOut: { $gt: today }
        })
            .select("checkIn checkOut -_id")
            .sort({ checkIn: 1 });

        res.status(200).json({
            success: true,
            propertyId,
            count: bookedRanges.length,
            bookedRanges
        });

    } catch (error) {
        next(error);
    }
};