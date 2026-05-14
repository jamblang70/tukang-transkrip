/**
 * SSE Manager
 * Manages Server-Sent Events connections for real-time progress updates
 */

/**
 * SSEManager class
 * Handles registration, event sending, and cleanup of SSE connections
 */
class SSEManager {
    constructor() {
        // Store connections in Map with sessionId as key
        this.connections = new Map();
        // Store heartbeat intervals for cleanup
        this.heartbeats = new Map();
    }

    /**
     * Register a new SSE connection
     * @param {string} sessionId - Unique session identifier
     * @param {Response} res - Express response object
     */
    addConnection(sessionId, res) {
        // Set up SSE headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        
        // Store the connection
        this.connections.set(sessionId, res);
        
        // Handle connection close event
        res.on('close', () => {
            this.removeConnection(sessionId);
        });
        
        // Send initial connection confirmation
        this.sendEvent(sessionId, {
            type: 'connected',
            sessionId: sessionId
        });
    }

    /**
     * Register a heartbeat interval for a session
     * @param {string} sessionId - Session identifier
     * @param {NodeJS.Timeout} interval - Interval timer
     */
    addHeartbeat(sessionId, interval) {
        this.heartbeats.set(sessionId, interval);
    }

    /**
     * Send event to a specific session
     * @param {string} sessionId - Session identifier
     * @param {object} data - Event data to send
     */
    sendEvent(sessionId, data) {
        const res = this.connections.get(sessionId);
        
        if (res) {
            // Format data as SSE event
            // SSE format: data: <json>\n\n
            res.write(`data: ${JSON.stringify(data)}\n\n`);
        }
    }

    /**
     * Remove connection when closed
     * @param {string} sessionId - Session identifier to remove
     */
    removeConnection(sessionId) {
        const res = this.connections.get(sessionId);
        
        if (res) {
            // End the response if it's still open
            if (!res.writableEnded) {
                res.end();
            }
            
            // Remove from connections map
            this.connections.delete(sessionId);
        }
        
        // Clear heartbeat interval if exists
        const heartbeat = this.heartbeats.get(sessionId);
        if (heartbeat) {
            clearInterval(heartbeat);
            this.heartbeats.delete(sessionId);
        }
    }

    /**
     * Get the number of active connections
     * @returns {number} Number of active connections
     */
    getConnectionCount() {
        return this.connections.size;
    }

    /**
     * Check if a session has an active connection
     * @param {string} sessionId - Session identifier to check
     * @returns {boolean} True if connection exists
     */
    hasConnection(sessionId) {
        return this.connections.has(sessionId);
    }
    
    /**
     * Clean up all connections and heartbeats
     * Used for testing and graceful shutdown
     */
    cleanup() {
        // Clear all heartbeat intervals
        for (const [sessionId, interval] of this.heartbeats.entries()) {
            clearInterval(interval);
        }
        this.heartbeats.clear();
        
        // Close all connections
        for (const [sessionId, res] of this.connections.entries()) {
            if (!res.writableEnded) {
                res.end();
            }
        }
        this.connections.clear();
    }
}

module.exports = SSEManager;
