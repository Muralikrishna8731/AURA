
const express = require("express");
const router = express.Router();

const Note = require("../models/Note");


// CREATE NOTE
router.post("/", async (req, res) => {
    try {
        const { title, content, category, isPinned } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Note title is required"
            });
        }

        const note = await Note.create({
            title,
            content,
            category,
            isPinned
        });

        res.status(201).json({
            success: true,
            message: "Note created successfully",
            note
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET ALL NOTES
router.get("/", async (req, res) => {
    try {
        const notes = await Note.find().sort({
            isPinned: -1,
            updatedAt: -1
        });

        res.json({
            success: true,
            count: notes.length,
            notes
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET ONE NOTE
router.get("/:id", async (req, res) => {
    try {
        const note = await Note.findById(req.params.id);

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found"
            });
        }

        res.json({
            success: true,
            note
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid note ID"
        });
    }
});


// UPDATE NOTE
router.patch("/:id", async (req, res) => {
    try {
        const allowedFields = [
            "title",
            "content",
            "category",
            "isPinned"
        ];

        const updates = {};

        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }

        if (updates.title !== undefined &&
            (typeof updates.title !== "string" || !updates.title.trim())) {
            return res.status(400).json({
                success: false,
                message: "Note title cannot be empty"
            });
        }

        const note = await Note.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found"
            });
        }

        res.json({
            success: true,
            message: "Note updated successfully",
            note
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// DELETE NOTE
router.delete("/:id", async (req, res) => {
    try {
        const note = await Note.findByIdAndDelete(req.params.id);

        if (!note) {
            return res.status(404).json({
                success: false,
                message: "Note not found"
            });
        }

        res.json({
            success: true,
            message: "Note deleted successfully"
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid note ID"
        });
    }
});


module.exports = router;
