import { useState, useEffect } from 'react'
import io from "socket.io-client"
const socket = io.connect("http://localhost:3001")

function App() {
    const [isMonitoring, setIsMonitoring] = useState(false)
    const [metrics, setMetrics] = useState(null)

    useEffect(() => {
        socket.on("monitor_data", (data) => {
            setMetrics(data)
        })
        return () => {
            socket.off("monitor_data")
        }
    }, [])

    const startMonitoring = () => {
        socket.emit("monitor_start")
        setIsMonitoring(true)
    }

    const stopMonitoring = () => {
        socket.emit("monitor_stop")
        setIsMonitoring(false)
    }


    console.log(metrics)

    return (
        <>

            {!isMonitoring ? (
                <button onClick={startMonitoring}>
                    Iniciar monitor
                </button>
            ) : (
                <button onClick={stopMonitoring}>
                    Parar monitor
                </button>
            )}

            {metrics ? (
                <div>
                    <p><b>Tiempo:</b> {new Date(metrics.timestamp).toLocaleString()}</p>
                    <p><b>Velocidad de bajada:</b> {metrics.download.MBps} Mbps</p>
                    <p><b>Velocidad de subida:</b> {metrics.upload.MBps} Mbps</p>
                    <p><b>Latencia:</b> {metrics.internet.latencyAvgMs} ms</p>
                    <p><b>Packet Loss: </b> {metrics.internet.packetLoss}%</p>
                    <p><b>Jitter: </b> {metrics.internet.jitterMs} ms</p>

                </div>
            ) : (
                <div>
                    <p><b>No hay datos</b></p>
                </div>
            )}



        </>
    )
}

export default App
