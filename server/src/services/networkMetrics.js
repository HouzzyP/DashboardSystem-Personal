import ping from "ping";
import si from "systeminformation";

const BYTES_TO_MEGABYTES = 1024 * 1024

function bytesToMBps(bytesPerSec) {
    return bytesPerSec / BYTES_TO_MEGABYTES;
}

function bytesToMbps(bytesPerSec) {
    return (bytesPerSec * 8) / 1_000_000;
}

// Hace varios ping y calcula latencia media, jitter y packet loss
async function pingTarget(target = '8.8.8.8', count = 5) {
    const times = [];
    let lost = 0;

    for (let i = 0; i < count; i++) {
        const res = await ping.promise.probe(target, { timeout: 2 });
        if (res.alive && res.time !== 'unknown') {
            times.push(Number(res.time));
        } else {
            lost++;
        }
    }

    const packetsSent = count;
    const packetsReceived = times.length;
    const packetLoss = ((packetsSent - packetsReceived) / packetsSent) * 100;

    let avg = null;
    let min = null;
    let max = null;
    let jitter = null;

    if (times.length > 0) {
        const sum = times.reduce((a, b) => a + b, 0);
        avg = sum / times.length;
        min = Math.min(...times);
        max = Math.max(...times);

        // jitter simple: promedio de |diff| entre muestras consecutivas
        if (times.length > 1) {
            let jitterSum = 0;
            for (let i = 1; i < times.length; i++) {
                jitterSum += Math.abs(times[i] - times[i - 1]);
            }
            jitter = jitterSum / (times.length - 1);
        }
    }

    return {
        target,
        packetsSent,
        packetsReceived,
        packetLoss,   // %
        latency: {
            avg,        // ms
            min,
            max,
            jitter,     // ms
        },
    };
}





export async function getNetworkData() {
    const iface = await si.networkInterfaces();
    const stats = await si.networkStats();
    const internetPing = await pingTarget('8.8.8.8', 5);

    const downloadMBps = bytesToMBps(stats[0].rx_sec);
    const uploadMBps = bytesToMBps(stats[0].tx_sec);
    const downloadMbps = bytesToMbps(stats[0].rx_sec);
    const uploadMbps = bytesToMbps(stats[0].tx_sec);

    return {
        timestamp: Date.now(),

        // Velocidades instantáneas
        download: {
            bytesPerSec: stats.rx_sec,
            MBps: Number(downloadMBps.toFixed(2)),
            Mbps: Number(downloadMbps.toFixed(2)),
        },
        upload: {
            bytesPerSec: stats.tx_sec,
            MBps: Number(uploadMBps.toFixed(2)),
            Mbps: Number(uploadMbps.toFixed(2)),
        },

        // Contadores y errores de la interfaz
        totals: {
            rx_bytes: stats.rx_bytes,
            tx_bytes: stats.tx_bytes,
            rx_dropped: stats.rx_dropped,
            tx_dropped: stats.tx_dropped,
        },

        // Info de la interfaz (puede variar según el SO)
        interface: {
            name: stats.iface,
            ip4: iface?.ip4,
            type: iface?.type,        // wired / wireless / etc
            speed: iface?.speed,      // Mbps de la interfaz
            operstate: iface?.operstate, // up / down
        },

        // Salud de conexión a internet (ping)
        internet: {
            target: internetPing.target,
            packetLoss: internetPing.packetLoss,        // %
            latencyAvgMs: internetPing.latency.avg,
            latencyMinMs: internetPing.latency.min,
            latencyMaxMs: internetPing.latency.max,
            jitterMs: internetPing.latency.jitter,
        },

        // Si quisieras agregar router:
        // router: routerPing,
    };

}
