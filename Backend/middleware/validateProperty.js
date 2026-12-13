const validatePropertyInput = (req, res, next) => {
    const body = req.body;

    // If no JSON body was sent at all, body is undefined
    if (!body || typeof body !== "object") {
        return res.status(400).json({
            success: false,
            message: "Request body is required"
        });
    }

    const { title, location, pricePerNight } = body;

    // We collect every problem here, so the user sees all of them at once
    const errors = [];

    if (typeof title !== "string" || title.trim() === "") {
        errors.push("Title is required and must be non-empty text");
    } else if (title.trim().length > 100) {
        errors.push("Title must be at most 100 characters");
    }

    if (typeof location !== "string" || location.trim() === "") {
        errors.push("Location is required and must be non-empty text");
    } else if (location.trim().length > 100) {
        errors.push("Location must be at most 100 characters");
    }

    if (
        typeof pricePerNight !== "number" ||
        !Number.isFinite(pricePerNight) ||
        pricePerNight <= 0
    ) {
        errors.push("Price per night must be a positive number");
    }

    if (errors.length > 0) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors
        });
    }

    next();
};

export default validatePropertyInput;