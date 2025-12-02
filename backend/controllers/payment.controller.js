import Coupon from "../models/coupon.model.js";
import Order from "../models/order.model.js";

export const placeOrder = async (req, res) => {
	try {
		const { products, couponCode } = req.body;

		if (!Array.isArray(products) || products.length === 0) {
			return res.status(400).json({ error: "Invalid or empty products array" });
		}

		// Calculate total amount
		let totalAmount = products.reduce((sum, product) => {
			return sum + product.price * (product.quantity || 1);
		}, 0);

		// Apply coupon if provided
		let coupon = null;
		if (couponCode) {
			coupon = await Coupon.findOne({ code: couponCode, userId: req.user._id, isActive: true });
			if (coupon) {
				const discount = totalAmount * (coupon.discountPercentage / 100);
				totalAmount = totalAmount - discount;
				
				// Deactivate coupon after use
				await Coupon.findOneAndUpdate(
					{
						code: couponCode,
						userId: req.user._id,
					},
					{
						isActive: false,
					}
				);
			}
		}

		// Create order
		const newOrder = new Order({
			user: req.user._id,
			products: products.map((product) => ({
				product: product._id || product.id,
				quantity: product.quantity || 1,
				price: product.price,
			})),
			totalAmount: totalAmount,
		});

		await newOrder.save();

		// Create new coupon if total amount is high enough (>= $200)
		if (totalAmount >= 200) {
			await createNewCoupon(req.user._id);
		}

		res.status(200).json({
			success: true,
			message: "Order placed successfully",
			orderId: newOrder._id,
			totalAmount: totalAmount,
		});
	} catch (error) {
		console.error("Error placing order:", error);
		res.status(500).json({ message: "Error placing order", error: error.message });
	}
};

async function createNewCoupon(userId) {
	await Coupon.findOneAndDelete({ userId });

	const newCoupon = new Coupon({
		code: "GIFT" + Math.random().toString(36).substring(2, 8).toUpperCase(),
		discountPercentage: 10,
		expirationDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
		userId: userId,
	});

	await newCoupon.save();

	return newCoupon;
}
