import express from "express";

import checkAuth from "../middleware/checkAuth.js";
import authorizeRole from "../middleware/authorizeRole.js";
import {
    createBooking,
    getMyBookings,
    cancelBooking
} from "../controller/bookingController.js";

const router = express.Router();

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

// A user can cancel only their own booking
router.patch(
    "/:id/cancel",
    checkAuth,
    authorizeRole("guest", "host"),
    cancelBooking
);

export default router;