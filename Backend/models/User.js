import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },

        // Not needed for accounts created through Google sign-in
        password: {
            type: String,
            required: function () {
                return !this.googleId;
            }
        },

        // Google's permanent id for this person (the "sub" value)
        googleId: {
            type: String,
            unique: true,
            sparse: true
        },

        role: {
            type: String,
            enum: ["guest", "host", "admin"],
            default: "guest"
        },

        hostApplicationStatus: {
            type: String,
            enum: ["not_applied", "pending", "approved", "rejected"],
            default: "not_applied"
        }
    },
    { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;