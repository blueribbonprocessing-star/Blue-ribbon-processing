// Netlify Serverless Function — Stripe Checkout Session Creator
// Endpoint: POST /.netlify/functions/create-checkout
//
// Required env variable in Netlify dashboard:
//   STRIPE_SECRET_KEY  (get from https://dashboard.stripe.com/apikeys)

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

// Your site URL — update this when you connect your domain
const SITE_URL = process.env.URL || 'http://localhost:8888';

exports.handler = async (event) => {
  // Only allow POST
  if (event.httpMethod !== 'POST') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'Method Not Allowed' })
    };
  }

  let cart;
  try {
    const body = JSON.parse(event.body);
    cart = body.cart;
  } catch {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Invalid request body' })
    };
  }

  // Validate cart
  if (!Array.isArray(cart) || cart.length === 0) {
    return {
      statusCode: 400,
      body: JSON.stringify({ error: 'Cart is empty' })
    };
  }

  // Convert cart items to Stripe line_items
  const lineItems = cart.map(item => ({
    price_data: {
      currency: 'usd',
      product_data: {
        name: item.name,
        // Optional: add images here if you add product photos later
      },
      unit_amount: Math.round(item.price * 100), // Stripe uses cents
    },
    quantity: item.qty,
  }));

  // Calculate total to determine shipping
  const totalCents = lineItems.reduce(
    (sum, item) => sum + item.price_data.unit_amount * item.quantity, 0
  );
  const FREE_SHIPPING_THRESHOLD_CENTS = 15000; // $150.00

  try {
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',

      // Collect customer email and shipping address
      customer_creation: 'always',
      shipping_address_collection: {
        allowed_countries: ['US'],
      },

      // Shipping options
      shipping_options: totalCents >= FREE_SHIPPING_THRESHOLD_CENTS
        ? [
            {
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: { amount: 0, currency: 'usd' },
                display_name: 'Free Shipping',
                delivery_estimate: {
                  minimum: { unit: 'business_day', value: 3 },
                  maximum: { unit: 'business_day', value: 7 },
                },
              },
            },
          ]
        : [
            {
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: { amount: 1500, currency: 'usd' },
                display_name: 'Standard Shipping',
                delivery_estimate: {
                  minimum: { unit: 'business_day', value: 3 },
                  maximum: { unit: 'business_day', value: 7 },
                },
              },
            },
            {
              shipping_rate_data: {
                type: 'fixed_amount',
                fixed_amount: { amount: 2500, currency: 'usd' },
                display_name: 'Express Shipping',
                delivery_estimate: {
                  minimum: { unit: 'business_day', value: 1 },
                  maximum: { unit: 'business_day', value: 3 },
                },
              },
            },
          ],

      // Redirect URLs
      success_url: `${SITE_URL}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${SITE_URL}/cart.html`,

      // Allow promo codes
      allow_promotion_codes: true,

      // Metadata for your records
      metadata: {
        source: 'blue-ribbon-processing-website',
        item_count: String(cart.length),
      },
    });

    return {
      statusCode: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
      },
      body: JSON.stringify({
        sessionId: session.id,
        url: session.url,
      }),
    };
  } catch (err) {
    console.error('Stripe error:', err.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message }),
    };
  }
};
