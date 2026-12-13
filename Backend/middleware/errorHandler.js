const errorHandler = (err, req, res, next) => {
    // Full details stay in the server terminal, never sent to the user
    console.error(err.stack);

    // 1. Malformed JSON sent by the client (for example a missing comma)
    if (err.type === "entity.parse.failed") {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON in request body"
        });
    }

    // 2. Mongoose validation error (a rule in the model was broken)
    if (err.name === "ValidationError") {
        const errors = Object.values(err.errors).map((e) => e.message);
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors
        });
    }

    // 3. Wrong data type, for example a bad ID format
    if (err.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid value provided"
        });
    }

    // 4. Duplicate value in a unique field (for example the same email twice)
    if (err.code === 11000) {
        return res.status(409).json({
            success: false,
            message: "A record with this value already exists"
        });
    }

    // 5. Everything else: hide internal details for real server failures
    const statusCode = err.statusCode || err.status || 500;

    res.status(statusCode).json({
        success: false,
        message: statusCode === 500 ? "Internal Server Error" : err.message
    });
};

export default errorHandler;