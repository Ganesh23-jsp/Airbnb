import express from "express";

import checkAuth from "../middleware/checkAuth.js";
import authorizeRole from "../middleware/authorizeRole.js";
import {
    createBooking,
    getMyBookings,
    cancelBooking,
    getHostBookings,
    extendBooking,
    getPropertyAvailability
} from "../controller/bookingController.js";

const router = express.Router();

// Public: booked date ranges of one property (dates only)
router.get("/availability/:id", getPropertyAvailability);

// Logged-in guests and hosts can book (a host still cannot book their own property)
router.post(
    "/",
    checkAuth,
    authorizeRole("guest", "host"),
    createBooking
);

// A logged-in user sees only their own bookings
router.get(
    "/my",
    checkAuth,
    authorizeRole("guest", "host"),
    getMyBookings
);

// A host sees bookings made on their own properties
router.get(
    "/host",
    checkAuth,
    authorizeRole("host"),
    getHostBookings
);

// A user can cancel only their own booking
router.patch(
    "/:id/cancel",
    checkAuth,
    authorizeRole("guest", "host"),
    cancelBooking
);

// A user can extend only their own booking
router.patch(
    "/:id/extend",
    checkAuth,
    authorizeRole("guest", "host"),
    extendBooking
);

export default router;