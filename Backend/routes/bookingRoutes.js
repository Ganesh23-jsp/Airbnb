import express from "express";

import checkAuth from "../middleware/checkAuth.js";
import authorizeRole from "../middleware/authorizeRole.js";

import { createBooking } from "../controller/bookingController.js";

const router = express.Router();

// Logged-in guests and hosts can book (a host still cannot book their own property)
router.post(
    "/",
    checkAuth,
    authorizeRole("guest", "host"),
    createBooking
);

export default router;