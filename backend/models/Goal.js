
const mongoose = require("mongoose");

const goalSchema = new mongoose.Schema(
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

        deadline: {
            type: Date,
            default: null
        },

        status: {
            type: String,
            enum: ["Active", "Completed"],
            default: "Active"
        }
    },
    {
        timestamps: true
    }
);

const Goal = mongoose.model("Goal", goalSchema);

module.exports = Goal;
