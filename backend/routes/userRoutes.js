
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/users");

const router = express.Router();

// Register a new user
router.post("/register", async (req, res) => {
    try {
        const {
            name,
            email,
            password,
            role = "Customer"
        } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim()
        ) {
            return res.status(400).json({
                error: "Name, email and password are required"
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return res.status(400).json({
                error: "Invalid email address"
            });
        }

        if (
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                error: "Password must contain at least 8 characters and at most 72 bytes"
            });
        }

        if (!["Customer", "Vendor"].includes(role)) {
            return res.status(400).json({
                error: "Invalid user role"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                error: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword,
            role
        });

        return res.status(201).json({
            message: "User registered successfully"
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                error: "Email already registered"
            });
        }

        console.error(error.message);

        return res.status(500).json({
            error: "Registration failed"
        });
    }
});

// Authenticate an existing user
router.post("/login", async (req, res) => {
    try {
        const { email, password, role } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                error: "Email and password are required"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        const validPassword = await bcrypt.compare(
            password,
            user.password
        );

        if (!validPassword) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        if (role && role !== user.role) {
            return res.status(403).json({
                error: "Incorrect user role"
            });
        }

        const token = jwt.sign(
            {
                id: user._id.toString(),
                role: user.role
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h",
                algorithm: "HS256"
            }
        );

        return res.status(200).json({
            message: "Login successful",
            token,
            role: user.role,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });

    } catch (error) {
        console.error(error.message);

        return res.status(500).json({
            error: "Login failed"
        });
    }
});

module.exports = router;
