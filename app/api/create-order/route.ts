
import Razorpay from "razorpay";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { cart, shipping } = body;

    // 1. Validate cart
    if (!Array.isArray(cart) || cart.length === 0) {
      return Response.json(
        { error: "Cart is empty" },
        { status: 400 }
      );
    }

    // 2. Validate Razorpay credentials
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!keyId || !keySecret) {
      console.error("Razorpay credentials are missing");

      return Response.json(
        { error: "Payment gateway configuration error" },
        { status: 500 }
      );
    }

    // 3. Calculate cart total
    const cartTotal = cart.reduce(
      (total: number, item: any) => {
        const price = Number(item.product?.price);
        const quantity = Number(item.quantity);

        if (
          !Number.isFinite(price) ||
          !Number.isInteger(quantity) ||
          price <= 0 ||
          quantity <= 0
        ) {
          throw new Error("Invalid cart item");
        }

        return total + price * quantity;
      },
      0
    );

    // 4. Calculate delivery charge
    const deliveryCharge =
      shipping?.country === "India" ? 0 : 1500;

    const totalWithDelivery =
      cartTotal + deliveryCharge;

    // 5. Validate amount
    const amount = Math.round(totalWithDelivery * 100);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return Response.json(
        { error: "Invalid payment amount" },
        { status: 400 }
      );
    }

    // 6. Initialize Razorpay
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    // 7. Create Razorpay order
    const order = await razorpay.orders.create({
      amount,
      currency: "INR",
      receipt: "receipt_" + Date.now(),
    });

    console.log("Razorpay order created:", order.id);

    // 8. Return order details
    return Response.json({
      success: true,
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
      total: totalWithDelivery,
      deliveryCharge,
    });

  } catch (error: any) {
    console.error("RAZORPAY ORDER ERROR:", {
      message: error?.message,
      statusCode: error?.statusCode,
      error: error?.error,
      response: error?.response?.data,
      stack: error?.stack,
    });

    return Response.json(
      {
        success: false,
        error:
          error?.error?.description ||
          error?.response?.data?.error?.description ||
          error?.message ||
          "Order creation failed",
      },
      { status: 500 }
    );
  }
}
