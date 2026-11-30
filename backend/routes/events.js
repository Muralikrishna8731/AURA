
const express = require("express");
const Event = require("../models/Event");

const router = express.Router();


// Validate event data
function validateEventData(data, requireAll = false) {
    const allowedFields = [
        "title",
        "description",
        "date",
        "startTime",
        "endTime",
        "category"
    ];

    for (const key of Object.keys(data)) {
        if (!allowedFields.includes(key)) {
            return `Invalid field: ${key}`;
        }
    }

    if (requireAll && (!data.title || !data.date)) {
        return "Title and date are required.";
    }

    if ("title" in data && !data.title.trim()) {
        return "Event title cannot be empty.";
    }

    if ("date" in data && isNaN(Date.parse(data.date))) {
        return "Please provide a valid event date.";
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (data.startTime && !timePattern.test(data.startTime)) {
        return "Invalid start time. Use HH:MM.";
    }

    if (data.endTime && !timePattern.test(data.endTime)) {
        return "Invalid end time. Use HH:MM.";
    }

    return null;
}


// CREATE EVENT
router.post("/", async (req, res) => {
    try {
        const validationError = validateEventData(req.body, true);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const event = await Event.create(req.body);

        res.status(201).json({
            success: true,
            message: "Event created successfully",
            event
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET ALL EVENTS
router.get("/", async (req, res) => {
    try {
        const events = await Event.find().sort({
            date: 1,
            startTime: 1
        });

        res.status(200).json({
            success: true,
            count: events.length,
            events
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET SINGLE EVENT
router.get("/:id", async (req, res) => {
    try {
        if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const event = await Event.findById(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        res.status(200).json({
            success: true,
            event
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// UPDATE EVENT
router.patch("/:id", async (req, res) => {
    try {
        if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const validationError = validateEventData(req.body);

        if (validationError) {
            return res.status(400).json({
                success: false,
                message: validationError
            });
        }

        const event = await Event.findByIdAndUpdate(
            req.params.id,
            req.body,
            {
                new: true,
                runValidators: true
            }
        );

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Event updated successfully",
            event
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// DELETE EVENT
router.delete("/:id", async (req, res) => {
    try {
        if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID."
            });
        }

        const event = await Event.findByIdAndDelete(req.params.id);

        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Event deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


module.exports = router;
