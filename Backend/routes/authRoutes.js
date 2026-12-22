import express from "express";

import {
    signup,
    login,
    googleLogin
} from "../controller/authController.js";

const router = express.Router();

// User signup
router.post("/signup", signup);

// User login
router.post("/login", login);

// Login with a Google account
router.post("/google", googleLogin);

export default router;