#!/usr/bin/env node
import cluster from "cluster"
import os from "os"

import { createServer, tryCreateDb } from "./scribe.js"

if (cluster.isPrimary) {
    tryCreateDb()
        .then(() => {
            // Default to one worker per CPU, but let the environment cap it. In a
            // container the CPU *limit* doesn't change os.cpus(), so without this
            // Scribe would fork one worker per HOST core (24 on this node) and OOM.
            const cpuCount = os.cpus().length
            const configured = Number(process.env.SCRIBE_WORKERS)
            const workers =
                Number.isFinite(configured) && configured > 0
                    ? Math.min(configured, cpuCount)
                    : cpuCount

            for (let i = 0; i < workers; i++) cluster.fork()

            cluster.on("exit", (worker) => {
                cluster.fork()
            })
        })
        .catch((error) => {
            throw error
        })
} else {
    createServer()
}
