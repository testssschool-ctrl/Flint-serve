import express from "express";
import Router from "./routes/api.js";
import LoginRoutes from "./routes/login.js";
import OrderRoutes from "./routes/orders.js";

const app = express();

const PORT = process.env.PORT || 5000;

app.use(express.json({ limit: "50mb" }));

app.use("/api", Router);
app.use("/auth", LoginRoutes);
app.use("/orders", OrderRoutes);
app.use("/images", express.static("./images"));

app.listen(PORT, () => console.log("Server running on port: " + PORT));
