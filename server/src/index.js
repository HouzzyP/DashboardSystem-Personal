import express from "express";
import cors from "cors";
import { Server } from "socket.io"
import http from "http";
import { getNetworkData } from "./services/networkMetrics.js"



const app = express();
app.use(cors());
const PORT = process.env.PORT || 3001;

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173",
        methods: ["GET", "POST"]
    }
})


io.on("connection", (socket) => {
    console.log("New client connected: ", socket.id);

    socket.data.isMonitoring = false;

    async function monitoringLoop() {
        while (socket.data.isMonitoring) {
            const health = await getNetworkData();
            socket.emit("monitor_data", health);

            await new Promise((res) => setTimeout(res, 500)); // espera exacta
        }
    }

    socket.on("monitor_start", (data) => {
        if (!socket.data.isMonitoring) {
            socket.data.isMonitoring = true
            monitoringLoop()
        }

    })

    socket.on("monitor_stop", () => {
        socket.data.isMonitoring = false
    })

    socket.on("disconnect", () => {
        socket.data.isMonitoring = false
    });
});

server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
