import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import User from "../models/User.js";
import jwt from "jsonwebtoken";

const googleClient = new OAuth2Client();

// Creates the login token (same contents as the password login)
const createToken = (user) =>
    jwt.sign(
        {
            userId: user._id,
            role: user.role
        },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );

// User signup
export const signup = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        // Validate required fields
        if (!name || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Name, email, and password are required"
            });
        }

        // Check whether user already exists
        const existingUser = await User.findOne({ email });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 12);

        // Create user
        const newUser = await User.create({
            name,
            email,
            password: hashedPassword
        });

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });

    } catch (error) {
        next(error);
    }
};


// User login
export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        // Validate required fields
        if (!email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        // Find user
        const user = await User.findOne({ email });

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Accounts created with Google sign-in have no password
        if (!user.password) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Compare password with hashed password
        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        // Generate JWT token
        const token = createToken(user);

        // Send response
        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
};


// Login with a Google account
export const googleLogin = async (req, res, next) => {
    try {
        const clientId = process.env.GOOGLE_CLIENT_ID;

        if (!clientId) {
            return res.status(503).json({
                success: false,
                message: "Google sign-in is not configured"
            });
        }

        const { credential } = req.body || {};

        if (typeof credential !== "string" || credential.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Google credential is required"
            });
        }

        // Google's library checks the signature, the audience (our client ID),
        // the issuer and the expiry time
        let payload;

        try {
            const ticket = await googleClient.verifyIdToken({
                idToken: credential,
                audience: clientId
            });

            payload = ticket.getPayload();
        } catch (error) {
            return res.status(401).json({
                success: false,
                message: "Invalid Google credential"
            });
        }

        if (
            !payload ||
            !payload.sub ||
            !payload.email ||
            payload.email_verified !== true
        ) {
            return res.status(401).json({
                success: false,
                message: "Google account email is not verified"
            });
        }

        const email = payload.email.toLowerCase();
        const name = (payload.name || email.split("@")[0]).trim();

        // 1. A returning Google user is found by Google's permanent user id
        let user = await User.findOne({ googleId: payload.sub });

        if (!user) {
            // 2. Otherwise look for an existing account with the same email
            user = await User.findOne({ email });

            if (user) {
                // Admins always log in with their password
                if (user.role === "admin") {
                    return res.status(403).json({
                        success: false,
                        message: "Admin accounts must log in with email and password"
                    });
                }

                // Link the Google account. Google has proven who owns this email,
                // so the old password is removed: someone else may have registered
                // this email with a password they chose.
                user.googleId = payload.sub;
                user.password = undefined;
                await user.save();
            } else {
                // 3. A new user always starts as a guest
                user = await User.create({
                    name,
                    email,
                    googleId: payload.sub
                });
            }
        }

        const token = createToken(user);

        res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        next(error);
    }
};