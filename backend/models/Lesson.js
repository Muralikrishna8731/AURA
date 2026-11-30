
const mongoose = require("mongoose");

const lessonSchema = new mongoose.Schema(
    {
        learningPath: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "LearningPath",
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            default: ""
        },

        isCompleted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

const Lesson = mongoose.model("Lesson", lessonSchema);

module.exports = Lesson;
