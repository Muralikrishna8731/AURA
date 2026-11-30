
const express = require("express");
const mongoose = require("mongoose");

const LearningPath = require("../models/LearningPath");
const Lesson = require("../models/Lesson");

const router = express.Router();

// GET — Fetch all learning paths
router.get("/", async (req, res) => {
    try {
        const paths = await LearningPath.find().sort({
            createdAt: -1
        });

        res.json({
            success: true,
            count: paths.length,
            learningPaths: paths
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// POST — Create a learning path
router.post("/", async (req, res) => {
    try {
        const { title, category, description } = req.body;

        if (!title || !category) {
            return res.status(400).json({
                success: false,
                message: "Title and category are required."
            });
        }

        const path = await LearningPath.create({
            title,
            category,
            description
        });

        res.status(201).json({
            success: true,
            message: "Learning path created successfully.",
            learningPath: path
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET — Fetch one learning path
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid learning path ID."
            });
        }

        const path = await LearningPath.findById(req.params.id);

        if (!path) {
            return res.status(404).json({
                success: false,
                message: "Learning path not found."
            });
        }

        res.json({
            success: true,
            learningPath: path
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// PATCH — Update a learning path
router.patch("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid learning path ID."
            });
        }

        const { title, category, description } = req.body;
        const updates = {};

        if (title !== undefined) updates.title = title;
        if (category !== undefined) updates.category = category;
        if (description !== undefined) updates.description = description;

        const path = await LearningPath.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!path) {
            return res.status(404).json({
                success: false,
                message: "Learning path not found."
            });
        }

        res.json({
            success: true,
            message: "Learning path updated successfully.",
            learningPath: path
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE — Delete a learning path and its lessons
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid learning path ID."
            });
        }

        const path = await LearningPath.findByIdAndDelete(
            req.params.id
        );

        if (!path) {
            return res.status(404).json({
                success: false,
                message: "Learning path not found."
            });
        }

        await Lesson.deleteMany({
            learningPath: req.params.id
        });

        res.json({
            success: true,
            message: "Learning path and its lessons deleted successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
