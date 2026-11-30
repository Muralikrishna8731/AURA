
const express = require("express");
const mongoose = require("mongoose");

const Lesson = require("../models/Lesson");
const LearningPath = require("../models/LearningPath");

const router = express.Router();

// GET — Fetch all lessons belonging to a learning path
router.get("/:learningPathId", async (req, res) => {
    try {
        const { learningPathId } = req.params;

        if (!mongoose.isValidObjectId(learningPathId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid learning path ID."
            });
        }

        const path = await LearningPath.findById(learningPathId);

        if (!path) {
            return res.status(404).json({
                success: false,
                message: "Learning path not found."
            });
        }

        const lessons = await Lesson.find({
            learningPath: learningPathId
        }).sort({ createdAt: 1 });

        res.json({
            success: true,
            count: lessons.length,
            lessons
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// POST — Create a lesson
router.post("/", async (req, res) => {
    try {
        const { learningPath, title, description } = req.body;

        if (!learningPath || !mongoose.isValidObjectId(learningPath)) {
            return res.status(400).json({
                success: false,
                message: "A valid learning path ID is required."
            });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Lesson title is required."
            });
        }

        const path = await LearningPath.findById(learningPath);

        if (!path) {
            return res.status(404).json({
                success: false,
                message: "Learning path not found."
            });
        }

        const lesson = await Lesson.create({
            learningPath,
            title,
            description
        });

        res.status(201).json({
            success: true,
            message: "Lesson created successfully.",
            lesson
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// PATCH — Update lesson or completion status
router.patch("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson ID."
            });
        }

        const { title, description, isCompleted } = req.body;
        const updates = {};

        if (title !== undefined) updates.title = title;
        if (description !== undefined) updates.description = description;

        if (isCompleted !== undefined) {
            if (typeof isCompleted !== "boolean") {
                return res.status(400).json({
                    success: false,
                    message: "isCompleted must be true or false."
                });
            }

            updates.isCompleted = isCompleted;
        }

        const lesson = await Lesson.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found."
            });
        }

        res.json({
            success: true,
            message: "Lesson updated successfully.",
            lesson
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE — Delete a lesson
router.delete("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid lesson ID."
            });
        }

        const lesson = await Lesson.findByIdAndDelete(req.params.id);

        if (!lesson) {
            return res.status(404).json({
                success: false,
                message: "Lesson not found."
            });
        }

        res.json({
            success: true,
            message: "Lesson deleted successfully."
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
