import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "./models/product.model.js";

dotenv.config();

const sampleProducts = [
	// Jeans
	{
		name: "Classic Blue Jeans",
		description: "Comfortable and stylish classic blue jeans. Perfect for everyday wear.",
		price: 49.99,
		category: "jeans",
		image: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=500",
		isFeatured: true,
	},
	{
		name: "Slim Fit Black Jeans",
		description: "Modern slim fit black jeans with stretch fabric for comfort.",
		price: 59.99,
		category: "jeans",
		image: "https://images.unsplash.com/photo-1565084888279-aca607ecce0c?w=500",
		isFeatured: false,
	},
	{
		name: "Vintage Denim Jeans",
		description: "Retro-style vintage denim jeans with a worn-in look.",
		price: 54.99,
		category: "jeans",
		image: "https://images.unsplash.com/photo-1582418702059-97ebaf8e0e1e?w=500",
		isFeatured: false,
	},
	{
		name: "Straight Leg Jeans",
		description: "Classic straight leg jeans in medium wash. Timeless style.",
		price: 49.99,
		category: "jeans",
		image: "https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=500",
		isFeatured: false,
	},

	// Bags
	{
		name: "Leather Crossbody Bag",
		description: "Elegant leather crossbody bag with adjustable strap. Perfect for daily use.",
		price: 79.99,
		category: "bags",
		image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
		isFeatured: true,
	},
	{
		name: "Designer Handbag",
		description: "Luxurious designer handbag with multiple compartments and premium materials.",
		price: 149.99,
		category: "bags",
		image: "https://images.unsplash.com/photo-1590874103328-eac38a683ce7?w=500",
		isFeatured: false,
	},
	{
		name: "Canvas Tote Bag",
		description: "Spacious canvas tote bag, perfect for shopping or beach trips.",
		price: 29.99,
		category: "bags",
		image: "https://images.unsplash.com/photo-1591561954557-26941169b49e?w=500",
		isFeatured: false,
	},
	{
		name: "Backpack",
		description: "Stylish and functional backpack with laptop compartment and water bottle holder.",
		price: 69.99,
		category: "bags",
		image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=500",
		isFeatured: false,
	},

	// Shoes
	{
		name: "Running Sneakers",
		description: "Comfortable running sneakers with cushioned sole and breathable mesh upper.",
		price: 89.99,
		category: "shoes",
		image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500",
		isFeatured: true,
	},
	{
		name: "Classic Leather Shoes",
		description: "Timeless leather dress shoes perfect for formal occasions.",
		price: 119.99,
		category: "shoes",
		image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=500",
		isFeatured: false,
	},
	{
		name: "Casual Canvas Sneakers",
		description: "Lightweight canvas sneakers for everyday casual wear.",
		price: 39.99,
		category: "shoes",
		image: "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=500",
		isFeatured: false,
	},
	{
		name: "High-Top Sneakers",
		description: "Stylish high-top sneakers with premium materials and comfortable fit.",
		price: 79.99,
		category: "shoes",
		image: "https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?w=500",
		isFeatured: false,
	},
	{
		name: "Boots",
		description: "Durable leather boots perfect for outdoor activities and winter weather.",
		price: 99.99,
		category: "shoes",
		image: "https://images.unsplash.com/photo-1608256246200-53e6092ff478?w=500",
		isFeatured: false,
	},
];

const seedDatabase = async () => {
	try {
		// Connect to MongoDB
		if (!process.env.MONGO_URI) {
			throw new Error("MONGO_URI is not defined in environment variables");
		}

		let mongoUri = process.env.MONGO_URI.trim();
		mongoUri = mongoUri.replace(/^["']|["']$/g, "");

		console.log("Connecting to MongoDB...");
		await mongoose.connect(mongoUri, {
			serverSelectionTimeoutMS: 30000,
			socketTimeoutMS: 45000,
			connectTimeoutMS: 30000,
		});
		console.log("✅ Connected to MongoDB");

		// Clear existing products (optional - comment out if you want to keep existing products)
		console.log("Clearing existing products...");
		await Product.deleteMany({});
		console.log("✅ Cleared existing products");

		// Insert sample products
		console.log("Inserting sample products...");
		await Product.insertMany(sampleProducts);
		console.log(`✅ Successfully inserted ${sampleProducts.length} products`);

		// Show summary
		const jeansCount = await Product.countDocuments({ category: "jeans" });
		const bagsCount = await Product.countDocuments({ category: "bags" });
		const shoesCount = await Product.countDocuments({ category: "shoes" });

		console.log("\n📊 Product Summary:");
		console.log(`   Jeans: ${jeansCount} products`);
		console.log(`   Bags: ${bagsCount} products`);
		console.log(`   Shoes: ${shoesCount} products`);
		console.log("\n✅ Database seeding completed successfully!");

		process.exit(0);
	} catch (error) {
		console.error("❌ Error seeding database:", error.message);
		process.exit(1);
	}
};

seedDatabase();

