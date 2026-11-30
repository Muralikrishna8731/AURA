
const mongoose = require("mongoose");

const learningPathSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true
        },

        category: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        }
    },
    {
        timestamps: true
    }
);

const LearningPath = mongoose.model(
    "LearningPath",
    learningPathSchema
);

module.exports = LearningPath;
