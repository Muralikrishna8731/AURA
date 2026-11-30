
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");

const taskRoutes = require("./routes/tasks");
const goalRoutes = require("./routes/goals");
const noteRoutes = require("./routes/notes");
const eventRoutes = require("./routes/events");

// SkillTrack routes
const learningPathRoutes = require("./routes/learningPaths");
const lessonRoutes = require("./routes/lessons");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Home route
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "AURA backend is running!",
        system: "AURA Personal AI Operating System"
    });
});

// Health check
app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "online",
        database: "connected"
    });
});

// Existing module APIs
app.use("/api/tasks", taskRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/events", eventRoutes);

// SkillTrack APIs
app.use("/api/learning-paths", learningPathRoutes);
app.use("/api/lessons", lessonRoutes);

// Start server
const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, () => {
            console.log(`AURA server running at http://localhost:${PORT}`);
            console.log("AURA Task API is ready!");
            console.log("AURA Goal API is ready!");
            console.log("AURA Notes API is ready!");
            console.log("AURA Calendar API is ready!");
            console.log("AURA SkillTrack API is ready!");
        });

    } catch (error) {
        console.error("AURA startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
