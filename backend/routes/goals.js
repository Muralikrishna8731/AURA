
const express = require("express");
const Goal = require("../models/Goal");

const router = express.Router();


// 1. CREATE GOAL
router.post("/", async (req, res) => {
    try {
        const { title, category, deadline } = req.body;

        if (!title || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Goal title is required"
            });
        }

        if (!category || !category.trim()) {
            return res.status(400).json({
                success: false,
                message: "Goal category is required"
            });
        }

        const goal = await Goal.create({
            title,
            category,
            deadline: deadline || null
        });

        res.status(201).json({
            success: true,
            message: "Goal created successfully",
            goal
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// 2. GET ALL GOALS
router.get("/", async (req, res) => {
    try {
        const goals = await Goal.find().sort({ createdAt: -1 });

        res.json({
            success: true,
            count: goals.length,
            goals
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// 3. GET SINGLE GOAL
router.get("/:id", async (req, res) => {
    try {
        const goal = await Goal.findById(req.params.id);

        if (!goal) {
            return res.status(404).json({
                success: false,
                message: "Goal not found"
            });
        }

        res.json({
            success: true,
            goal
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid goal ID"
        });
    }
});


// 4. UPDATE GOAL
router.patch("/:id", async (req, res) => {
    try {
        const allowedFields = ["title", "category", "deadline", "status"];

        const updates = {};

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        const goal = await Goal.findByIdAndUpdate(
            req.params.id,
            updates,
            {
                new: true,
                runValidators: true
            }
        );

        if (!goal) {
            return res.status(404).json({
                success: false,
                message: "Goal not found"
            });
        }

        res.json({
            success: true,
            message: "Goal updated successfully",
            goal
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});


// 5. DELETE GOAL
router.delete("/:id", async (req, res) => {
    try {
        const goal = await Goal.findByIdAndDelete(req.params.id);

        if (!goal) {
            return res.status(404).json({
                success: false,
                message: "Goal not found"
            });
        }

        res.json({
            success: true,
            message: "Goal deleted successfully"
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid goal ID"
        });
    }
});


module.exports = router;
