import mongoose from "mongoose";

const connectDB = async () => {
    try {
        // Uses MONGO_URI from .env when it is set, otherwise the local address used so far
        const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/airbnb";

        await mongoose.connect(MONGO_URI);

        console.log("MongoDB connected successfully");

        console.log("Connected database:", mongoose.connection.name);
        console.log("Connected host:", mongoose.connection.host);
    } catch (error) {
        console.error("MongoDB connection failed:", error.message);
        process.exit(1);
    }
};

export default connectDB;