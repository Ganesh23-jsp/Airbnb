import mongoose from "mongoose";

const bookingNightSchema = new mongoose.Schema({
    property: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Property",
        required: true
    },

    // Which booking owns this night (needed to release the nights on cancel)
    booking: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Booking",
        required: true
    },

    // One night, stored as 00:00 UTC of that date
    date: {
        type: Date,
        required: true
    }
});

// The database rule: the same property cannot have the same night twice
bookingNightSchema.index({ property: 1, date: 1 }, { unique: true });

// Speeds up "release all nights of this booking"
bookingNightSchema.index({ booking: 1 });

const BookingNight = mongoose.model("BookingNight", bookingNightSchema);

export default BookingNight;