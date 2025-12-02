import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

let redisInstance = null;

// Validate Redis URL format
const isValidRedisUrl = (url) => {
	if (!url || typeof url !== "string") return false;
	const trimmed = url.trim();
	// Check if it's a valid Redis URL format (redis://, rediss://)
	// Note: Upstash REST URLs (https://) won't work with ioredis - need Redis protocol URL
	return (
		trimmed.startsWith("redis://") ||
		trimmed.startsWith("rediss://")
	);
};

// Check if URL is Upstash REST URL (which won't work with ioredis)
const isUpstashRestUrl = (url) => {
	if (!url || typeof url !== "string") return false;
	const trimmed = url.trim();
	return trimmed.startsWith("https://") && trimmed.includes("upstash.io");
};

// Only create Redis connection if URL is provided and valid
if (process.env.UPSTASH_REDIS_URL) {
	const redisUrl = process.env.UPSTASH_REDIS_URL.trim();
	
	// Check if user provided Upstash REST URL instead of Redis protocol URL
	if (isUpstashRestUrl(redisUrl)) {
		console.error("\n❌ [Redis] Invalid URL format detected!");
		console.error("You provided an Upstash REST URL (https://), but ioredis needs the Redis protocol URL.");
		console.error("\n📋 How to get the correct URL from Upstash:");
		console.error("1. Go to your Upstash dashboard: https://console.upstash.com");
		console.error("2. Click on your Redis database");
		console.error("3. Go to the 'Details' or 'Redis' tab");
		console.error("4. Copy the 'Redis URL' (starts with rediss://)");
		console.error("   NOT the 'REST URL' (starts with https://)");
		console.error("\n✅ Correct format: rediss://default:TOKEN@HOST:PORT");
		console.error("❌ Wrong format: https://sincere-imp-24705.upstash.io");
		console.error("\nRedis features will be disabled until you update UPSTASH_REDIS_URL.\n");
	} else if (!isValidRedisUrl(redisUrl)) {
		console.warn(
			"[Redis] Invalid UPSTASH_REDIS_URL format. Expected format: redis://... or rediss://..."
		);
		console.warn("Redis features will be disabled.");
		} else {
		try {
			// Check if it's an Upstash URL
			const isUpstash = redisUrl.includes("upstash.io") || redisUrl.includes("upstash.com");
			
			redisInstance = new Redis(redisUrl, {
				retryStrategy: (times) => {
					// For Upstash, be more lenient with retries
					if (isUpstash) {
						// Silently retry up to 10 times, then stop this attempt
						if (times > 10) {
							return null; // Stop this retry, but allow future connections
						}
						return Math.min(times * 100, 3000);
					} else {
						// For other Redis instances
						if (times > 5) {
							console.error("[Redis] Max retry attempts reached. Disabling Redis connection.");
							redisInstance = null;
							return null;
						}
						return Math.min(times * 50, 2000);
					}
				},
				maxRetriesPerRequest: isUpstash ? 3 : 1, // More retries for Upstash
				enableOfflineQueue: false,
				connectTimeout: 10000, // Increased timeout for Upstash
				lazyConnect: true,
				keepAlive: 30000, // Keep connection alive
				// Upstash-specific settings
				...(isUpstash && {
					family: 4, // Use IPv4
					enableReadyCheck: true,
					maxRetriesPerRequest: 3,
				}),
			});

			// Track connection state
			let isConnected = false;
			let hasLoggedConnection = false;

			redisInstance.on("error", (err) => {
				// Handle ECONNRESET gracefully (common with Upstash) - don't log these
				if (err.message.includes("ECONNRESET") || err.message.includes("Connection is closed")) {
					isConnected = false;
					hasLoggedConnection = false; // Allow logging on next successful connection
					return;
				}
				// Only log persistent errors, not connection resets
				if (!err.message.includes("EPERM") && 
				    !err.message.includes("ECONNREFUSED") &&
				    !err.message.includes("max retries")) {
					console.error("[Redis] Connection error:", err.message);
				}
			});

			redisInstance.on("connect", () => {
				isConnected = true;
				// Only log connection once to avoid spam
				if (!hasLoggedConnection) {
					console.log("[Redis] Connected successfully");
					hasLoggedConnection = true;
				}
			});

			redisInstance.on("close", () => {
				isConnected = false;
				hasLoggedConnection = false; // Reset so we log on next connection
			});

			redisInstance.on("ready", () => {
				isConnected = true;
				// Only log once
				if (!hasLoggedConnection) {
					console.log("[Redis] Ready and connected");
					hasLoggedConnection = true;
				}
			});

			// Try to connect, but don't crash if it fails
			redisInstance.connect().catch((err) => {
				console.warn("[Redis] Initial connection failed. Will retry on first use:", err.message);
				// Don't set to null - allow retry on first use
			});
		} catch (error) {
			console.error("[Redis] Failed to initialize:", error.message);
			redisInstance = null;
		}
	}
} else {
	console.warn("[Redis] UPSTASH_REDIS_URL not provided, Redis features will be disabled");
}

// Export a wrapper that handles null redis gracefully
export const redisClient = redisInstance;

// Helper functions that handle null redis and connection resets
export const redis = {
	get: async (key) => {
		if (!redisInstance) return null;
		try {
			// Ensure connection before operation
			if (redisInstance.status !== "ready") {
				await redisInstance.connect().catch(() => {});
			}
			return await redisInstance.get(key);
		} catch (error) {
			// Handle connection reset gracefully
			if (error.message.includes("ECONNRESET") || error.message.includes("Connection is closed")) {
				// Silently fail - will retry on next request
				return null;
			}
			console.error("[Redis] Get error:", error.message);
			return null;
		}
	},
	set: async (key, value, ...args) => {
		if (!redisInstance) return;
		try {
			// Ensure connection before operation
			if (redisInstance.status !== "ready") {
				await redisInstance.connect().catch(() => {});
			}
			return await redisInstance.set(key, value, ...args);
		} catch (error) {
			// Handle connection reset gracefully
			if (error.message.includes("ECONNRESET") || error.message.includes("Connection is closed")) {
				// Silently fail - will retry on next request
				return;
			}
			console.error("[Redis] Set error:", error.message);
		}
	},
	del: async (key) => {
		if (!redisInstance) return;
		try {
			// Ensure connection before operation
			if (redisInstance.status !== "ready") {
				await redisInstance.connect().catch(() => {});
			}
			return await redisInstance.del(key);
		} catch (error) {
			// Handle connection reset gracefully
			if (error.message.includes("ECONNRESET") || error.message.includes("Connection is closed")) {
				// Silently fail - will retry on next request
				return;
			}
			console.error("[Redis] Del error:", error.message);
		}
	},
	exists: async (key) => {
		if (!redisInstance) return 0;
		try {
			// Ensure connection before operation
			if (redisInstance.status !== "ready") {
				await redisInstance.connect().catch(() => {});
			}
			return await redisInstance.exists(key);
		} catch (error) {
			// Handle connection reset gracefully
			if (error.message.includes("ECONNRESET") || error.message.includes("Connection is closed")) {
				// Silently fail - will retry on next request
				return 0;
			}
			console.error("[Redis] Exists error:", error.message);
			return 0;
		}
	},
};
