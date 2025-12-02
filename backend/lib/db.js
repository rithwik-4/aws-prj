import mongoose from "mongoose";

export const connectDB = async () => {
	try {
		if (!process.env.MONGO_URI) {
			throw new Error("MONGO_URI is not defined in environment variables");
		}

		// Clean and validate the connection string
		let mongoUri = process.env.MONGO_URI.trim();
		
		// Remove surrounding quotes if present
		mongoUri = mongoUri.replace(/^["']|["']$/g, "");
		
		// Validate the connection string starts with correct scheme
		if (!mongoUri.startsWith("mongodb://") && !mongoUri.startsWith("mongodb+srv://")) {
			throw new Error(
				`Invalid connection string format. Must start with "mongodb://" or "mongodb+srv://".\n` +
				`Current value starts with: "${mongoUri.substring(0, 20)}..."`
			);
		}
		
		// Parse connection options
		const options = {
			serverSelectionTimeoutMS: 30000, // 30 seconds for initial connection
			socketTimeoutMS: 45000,
			connectTimeoutMS: 30000,
			maxPoolSize: 10,
			retryWrites: true,
			w: "majority",
		};

		// For MongoDB Atlas, configure SSL/TLS properly
		if (mongoUri.includes("mongodb.net") || mongoUri.includes("atlas")) {
			// MongoDB Atlas requires SSL/TLS
			options.tls = true;
			// In production, use strict certificate validation
			// In development, you can set this to true if you have certificate issues
			options.tlsAllowInvalidCertificates = false;
		}

		// Check if connection string already has query parameters
		const hasQueryParams = mongoUri.includes("?");
		
		// Ensure connection string has proper format
		let finalUri = mongoUri;
		if (mongoUri.includes("mongodb.net") && !hasQueryParams) {
			// Add default query parameters if not present
			finalUri = `${mongoUri}?retryWrites=true&w=majority`;
		}

		console.log("Attempting to connect to MongoDB...");
		const conn = await mongoose.connect(finalUri, options);
		console.log(`✅ MongoDB connected successfully: ${conn.connection.host}`);
		console.log(`   Database: ${conn.connection.name}`);
		
		// Handle connection events
		mongoose.connection.on("error", (err) => {
			console.error("MongoDB connection error:", err.message);
		});

		mongoose.connection.on("disconnected", () => {
			console.warn("MongoDB disconnected. Attempting to reconnect...");
		});

		mongoose.connection.on("reconnected", () => {
			console.log("MongoDB reconnected successfully");
		});

	} catch (error) {
		console.error("\n❌ Error connecting to MONGODB:", error.message);
		
		if (error.message.includes("Invalid scheme") || error.message.includes("Invalid connection string format")) {
			console.error("\n=== MongoDB Connection String Format Error ===");
			console.error("\nYour connection string format is incorrect.");
			console.error("\nCorrect format examples:");
			console.error("  mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority");
			console.error("  mongodb://username:password@host:port/dbname");
			console.error("\nCommon mistakes:");
			console.error("  ❌ Don't wrap the connection string in quotes in .env file");
			console.error("  ❌ Don't include extra spaces or newlines");
			console.error("  ✓ Should start with mongodb:// or mongodb+srv://");
			console.error("\nYour .env file should look like:");
			console.error("  MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/dbname?retryWrites=true&w=majority");
			console.error("\nNOT like:");
			console.error('  MONGO_URI="mongodb+srv://..."');
			console.error("  MONGO_URI='mongodb+srv://...'");
		} else if (error.message.includes("SSL") || error.message.includes("TLS") || error.message.includes("tlsv1")) {
			console.error("\n=== MongoDB SSL/TLS Connection Error ===");
			console.error("\nTroubleshooting steps:");
			console.error("1. Verify your connection string format:");
			console.error("   Format: mongodb+srv://username:password@cluster.mongodb.net/dbname?retryWrites=true&w=majority");
			console.error("\n2. For MongoDB Atlas:");
			console.error("   ✓ Go to Atlas Dashboard → Network Access → Add your IP address (or 0.0.0.0/0 for all)");
			console.error("   ✓ Verify Database Access → Check username and password");
			console.error("   ✓ Regenerate connection string from Atlas → Connect → Connect your application");
			console.error("\n3. Common issues:");
			console.error("   - IP address not whitelisted");
			console.error("   - Incorrect username or password");
			console.error("   - Connection string missing query parameters");
			console.error("   - Network/firewall blocking connection");
			console.error("\n4. Test your connection string:");
			console.error("   Try connecting using MongoDB Compass or mongosh to verify the connection string works");
		} else if (error.message.includes("authentication")) {
			console.error("\n=== MongoDB Authentication Error ===");
			console.error("Please verify:");
			console.error("1. Username and password in connection string are correct");
			console.error("2. Database user has proper permissions in MongoDB Atlas");
		} else if (error.message.includes("timeout") || error.message.includes("ECONNREFUSED")) {
			console.error("\n=== MongoDB Connection Timeout ===");
			console.error("Please verify:");
			console.error("1. Your internet connection is active");
			console.error("2. IP address is whitelisted in MongoDB Atlas");
			console.error("3. MongoDB Atlas cluster is running");
		}
		
		console.error("\n⚠️  Application will exit. Please fix the MongoDB connection and restart.");
		console.error(`   Current MONGO_URI format: ${process.env.MONGO_URI ? 'Set (check format)' : 'Not set'}`);
		process.exit(1);
	}
};
