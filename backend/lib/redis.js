import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

let redisInstance = null;

// Validate Redis URL format
const isValidRedisUrl = (url) => {
	if (!url || typeof url !== "string") return false;
	const trimmed = url.trim();
	// Check if it's a valid Redis URL format (redis://, rediss://, or Upstash format)
	return (
		trimmed.startsWith("redis://") ||
		trimmed.startsWith("rediss://") ||
		trimmed.includes("upstash.io") ||
		trimmed.includes("upstash.com")
	);
};

// Only create Redis connection if URL is provided and valid
if (process.env.UPSTASH_REDIS_URL) {
	const redisUrl = process.env.UPSTASH_REDIS_URL.trim();
	
	if (!isValidRedisUrl(redisUrl)) {
		console.warn(
			"[Redis] Invalid UPSTASH_REDIS_URL format. Expected format: redis://... or rediss://... or Upstash URL. Redis features will be disabled."
		);
	} else {
		try {
			redisInstance = new Redis(redisUrl, {
				retryStrategy: (times) => {
					// Stop retrying after 5 attempts
					if (times > 5) {
						console.error("[Redis] Max retry attempts reached. Disabling Redis connection.");
						redisInstance = null;
						return null; // Stop retrying
					}
					const delay = Math.min(times * 50, 2000);
					return delay;
				},
				maxRetriesPerRequest: 1,
				enableOfflineQueue: false,
				connectTimeout: 5000,
				lazyConnect: true, // Don't connect immediately
			});

			redisInstance.on("error", (err) => {
				// Only log if it's not a connection refused (which we handle)
				if (!err.message.includes("EPERM") && !err.message.includes("ECONNREFUSED")) {
					console.error("[Redis] Connection error:", err.message);
				}
			});

			redisInstance.on("connect", () => {
				console.log("[Redis] Connected successfully");
			});

			// Try to connect, but don't crash if it fails
			redisInstance.connect().catch((err) => {
				console.warn("[Redis] Failed to connect. Redis features will be disabled:", err.message);
				redisInstance = null;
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

// Helper functions that handle null redis
export const redis = {
	get: async (key) => {
		if (!redisInstance) return null;
		try {
			return await redisInstance.get(key);
		} catch (error) {
			console.error("[Redis] Get error:", error.message);
			return null;
		}
	},
	set: async (key, value, ...args) => {
		if (!redisInstance) return;
		try {
			return await redisInstance.set(key, value, ...args);
		} catch (error) {
			console.error("[Redis] Set error:", error.message);
		}
	},
	del: async (key) => {
		if (!redisInstance) return;
		try {
			return await redisInstance.del(key);
		} catch (error) {
			console.error("[Redis] Del error:", error.message);
		}
	},
	exists: async (key) => {
		if (!redisInstance) return 0;
		try {
			return await redisInstance.exists(key);
		} catch (error) {
			console.error("[Redis] Exists error:", error.message);
			return 0;
		}
	},
};
