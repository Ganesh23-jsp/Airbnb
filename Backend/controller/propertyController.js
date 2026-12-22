
import Property from "../models/Property.js";
import mongoose from "mongoose";
import { saveImages } from "../middleware/uploadImages.js";

const MAX_IMAGES_PER_PROPERTY = 10;

// GET all properties (with optional filters)
export const getProperties = async (req, res, next) => {
    try {
        const { location, minPrice, maxPrice } = req.query;
        const filter = {};

        if (location !== undefined) {
            if (typeof location !== "string" || location.trim() === "") {
                return res.status(400).json({
                    success: false,
                    message: "location must be non-empty text"
                });
            }

            // Escape special characters so the text is searched literally
            const escaped = location.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            filter.location = { $regex: escaped, $options: "i" };
        }

        const parsePrice = (value) => {
            if (typeof value !== "string" || value.trim() === "") return null;
            const number = Number(value);
            return Number.isFinite(number) && number >= 0 ? number : null;
        };

        let min;
        let max;

        if (minPrice !== undefined) {
            min = parsePrice(minPrice);
            if (min === null) {
                return res.status(400).json({
                    success: false,
                    message: "minPrice must be a non-negative number"
                });
            }
        }

        if (maxPrice !== undefined) {
            max = parsePrice(maxPrice);
            if (max === null) {
                return res.status(400).json({
                    success: false,
                    message: "maxPrice must be a non-negative number"
                });
            }
        }

        if (min !== undefined && max !== undefined && min > max) {
            return res.status(400).json({
                success: false,
                message: "minPrice cannot be greater than maxPrice"
            });
        }

        if (min !== undefined || max !== undefined) {
            filter.pricePerNight = {};
            if (min !== undefined) filter.pricePerNight.$gte = min;
            if (max !== undefined) filter.pricePerNight.$lte = max;
        }

        const properties = await Property.find(filter);

        res.status(200).json({
            success: true,
            count: properties.length,
            properties
        });

    } catch (error) {
        next(error);
    }
};

// POST create a property
export const createProperty = async (req, res, next) => {
    try {
        const { title, location, pricePerNight } = req.body;

        if (!title || !location || pricePerNight === undefined) {
            return res.status(400).json({
                success: false,
                message: "Title, location, and price are required"
            });
        }

        if (
            typeof pricePerNight !== "number" ||
            !Number.isFinite(pricePerNight) ||
            pricePerNight <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Price must be a positive number"
            });
        }

        const newProperty = await Property.create({
            title,
            location,
            pricePerNight,
            owner: req.user.userId
        });

        res.status(201).json({
            success: true,
            message: "Property created successfully",
            property: newProperty
        });

    } catch (error) {
        next(error);
    }
};


// PUT update a property
export const updateProperty = async (req, res, next) => {
    try {
        const propertyId = req.params.id;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID"
            });
        }

        const { title, location, pricePerNight } = req.body;

        if (!title || !location || pricePerNight === undefined) {
            return res.status(400).json({
                success: false,
                message: "Title, location, and price are required"
            });
        }

        if (
            typeof pricePerNight !== "number" ||
            !Number.isFinite(pricePerNight) ||
            pricePerNight <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Price must be a positive number"
            });
        }

        const filter = {
            _id: propertyId
        };

        // Hosts can update only their own properties
        if (req.user.role !== "admin") {
            filter.owner = req.user.userId;
        }

        const updatedProperty = await Property.findOneAndUpdate(
            filter,
            {
                title,
                location,
                pricePerNight
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!updatedProperty) {
            return res.status(404).json({
                success: false,
                message: "Property not found or you do not own this property"
            });
        }

        res.status(200).json({
            success: true,
            message: "Property updated successfully",
            property: updatedProperty
        });

    } catch (error) {
        next(error);
    }
};


// DELETE a property
export const deleteProperty = async (req, res, next) => {
    try {
        const propertyId = req.params.id;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID"
            });
        }

        const filter = {
            _id: propertyId
        };

        // Hosts can delete only their own properties
        if (req.user.role !== "admin") {
            filter.owner = req.user.userId;
        }

        const deletedProperty = await Property.findOneAndDelete(filter);

        if (!deletedProperty) {
            return res.status(404).json({
                success: false,
                message: "Property not found or you do not own this property"
            });
        }

        res.status(200).json({
            success: true,
            message: "Property deleted successfully",
            property: deletedProperty
        });

    } catch (error) {
        next(error);
    }
};



// POST upload photos for a property
export const uploadPropertyImages = async (req, res, next) => {
    try {
        const propertyId = req.params.id;

        if (!mongoose.isValidObjectId(propertyId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid property ID"
            });
        }

        const filter = {
            _id: propertyId
        };

        // Hosts can add photos only to their own properties
        if (req.user.role !== "admin") {
            filter.owner = req.user.userId;
        }

        const property = await Property.findOne(filter);

        if (!property) {
            return res.status(404).json({
                success: false,
                message: "Property not found or you do not own this property"
            });
        }

        const currentCount = (property.images || []).length;

        if (currentCount + req.imageFiles.length > MAX_IMAGES_PER_PROPERTY) {
            return res.status(400).json({
                success: false,
                message: `A property can have at most ${MAX_IMAGES_PER_PROPERTY} photos`
            });
        }

        const paths = await saveImages(req.imageFiles);

        const updatedProperty = await Property.findOneAndUpdate(
            filter,
            { $push: { images: { $each: paths } } },
            { new: true }
        );

        res.status(201).json({
            success: true,
            message: "Photos uploaded successfully",
            property: updatedProperty
        });

    } catch (error) {
        next(error);
    }
};