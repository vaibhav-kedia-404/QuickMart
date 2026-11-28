
const express = require("express");
const mongoose = require("mongoose");
const Product = require("../models/Product");

const {
    authenticate,
    requireVendor
} = require("../middleware/auth");

const router = express.Router();

router.use(authenticate, requireVendor);

// Validate product ID
router.param("id", (req, res, next, id) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        return res.status(400).json({
            error: "Invalid product ID"
        });
    }

    next();
});

// Handle database errors
function handleError(res, error) {
    if (
        error.name === "ValidationError" ||
        error.name === "CastError"
    ) {
        return res.status(400).json({
            error: error.message
        });
    }

    console.error(error.message);

    return res.status(500).json({
        error: "Internal server error"
    });
}

// CREATE a product
router.post("/", async (req, res) => {
    try {
        const {
            name,
            category,
            description,
            price,
            quantity,
            imageUrl
        } = req.body;

        const product = await Product.create({
            name,
            category,
            description,
            price,
            quantity,
            imageUrl,
            vendor: req.user.id
        });

        res.status(201).json(product);

    } catch (error) {
        handleError(res, error);
    }
});

// READ all products belonging to the vendor
router.get("/", async (req, res) => {
    try {
        const products = await Product.find({
            vendor: req.user.id
        }).sort({ createdAt: -1 });

        res.status(200).json(products);

    } catch (error) {
        handleError(res, error);
    }
});

// READ a specific product
router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findOne({
            _id: req.params.id,
            vendor: req.user.id
        });

        if (!product) {
            return res.status(404).json({
                error: "Product not found"
            });
        }

        res.status(200).json(product);

    } catch (error) {
        handleError(res, error);
    }
});

// UPDATE a product
router.put("/:id", async (req, res) => {
    try {
        const allowedFields = [
            "name",
            "category",
            "description",
            "price",
            "quantity",
            "imageUrl"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({
                error: "No valid fields provided"
            });
        }

        const product = await Product.findOneAndUpdate(
            {
                _id: req.params.id,
                vendor: req.user.id
            },
            { $set: updates },
            {
                new: true,
                runValidators: true
            }
        );

        if (!product) {
            return res.status(404).json({
                error: "Product not found"
            });
        }

        res.status(200).json(product);

    } catch (error) {
        handleError(res, error);
    }
});

// DELETE a product
router.delete("/:id", async (req, res) => {
    try {
        const product = await Product.findOneAndDelete({
            _id: req.params.id,
            vendor: req.user.id
        });

        if (!product) {
            return res.status(404).json({
                error: "Product not found"
            });
        }

        res.status(200).json({
            message: "Product deleted successfully"
        });

    } catch (error) {
        handleError(res, error);
    }
});

module.exports = router;
