
const express = require("express");
const mongoose = require("mongoose");
const path = require("path");

const app = express();

const prometheus = require("prom-client");

prometheus.collectDefaultMetrics();

const httpRequests = new prometheus.Counter({
    name: "quickmart_http_requests_total",
    help: "Total HTTP requests processed by QuickMart",
    labelNames: ["method", "status_code"]
});

const httpDuration = new prometheus.Histogram({
    name: "quickmart_http_request_duration_seconds",
    help: "QuickMart HTTP request duration in seconds",
    labelNames: ["method"],
    buckets: [0.005, 0.01, 0.05, 0.1, 0.5, 1, 5]
});

app.use((req, res, next) => {
    if (req.path === "/metrics" || req.path === "/health") {
        return next();
    }

    const end = httpDuration.startTimer({
        method: req.method
    });

    res.on("finish", () => {
        console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    application: "QuickMart",
    level: res.statusCode >= 500 ? "ERROR" :
           res.statusCode >= 400 ? "WARN" : "INFO",
    method: req.method,
    path: req.path,
    status: res.statusCode
}));
        httpRequests.inc({
            method: req.method,
            status_code: String(res.statusCode)
        });

        end();
    });

    next();
});

app.get("/metrics", async (req, res) => {
    try {
        res.set("Content-Type", prometheus.register.contentType);
        res.end(await prometheus.register.metrics());
    } catch (error) {
        res.status(500).end("Metrics collection failed");
    }
});

const PORT = process.env.PORT || 5003;

// Validate environment configuration
if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error("Required environment variables are missing");
    process.exit(1);
}

app.use(express.json());

// Serve authentication APIs
const userRoutes = require("./routes/userRoutes");
app.use("/api/users", userRoutes);
const productRoutes = require("./routes/productRoutes");
app.use("/api/products", productRoutes);

// Health check
app.get("/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        status: connected ? "healthy" : "unhealthy",
        database: connected ? "connected" : "disconnected"
    });
});

// Serve the frontend without exposing backend files
const frontendPath = path.join(__dirname, "..");

app.get("/", (req, res) => {
    res.sendFile(path.join(frontendPath, "home.html"));
});

app.use("/css", express.static(path.join(frontendPath, "css")));
app.use("/images", express.static(path.join(frontendPath, "images")));
app.use("/img", express.static(path.join(frontendPath, "img")));
app.get("/:page", (req, res, next) => {
    const page = req.params.page;

    if (!/^[a-zA-Z0-9 _&.,()-]+\.html$/.test(page)) {
        return next();
    }

    res.sendFile(path.join(frontendPath, page));
});

// Error handling
app.use((req, res) => {
    res.status(404).json({
        error: "Resource not found"
    });
});

app.use((err, req, res, next) => {
    console.error(err.message);

    const status = err.status || 500;

    res.status(status).json({
        error: status === 500
            ? "Internal server error"
            : "Invalid request or resource unavailable"
    });
});

// Connect database before starting server
mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log("MongoDB connected");

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error("MongoDB connection failed:", err.message);
        process.exit(1);
    });
