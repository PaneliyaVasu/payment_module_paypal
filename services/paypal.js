const axios = require("axios");
const { json } = require("express");

async function generateAccessToken() {
  const response = await axios({
    url: `${process.env.PAYPAL_BASE_URL}/v1/oauth2/token`,
    method: "post",
    data: "grant_type=client_credentials",
    auth: {
      username: process.env.PAYPAL_CLIENT_ID,
      password: process.env.PAYPAL_SECRET,
    },
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });

  return response.data.access_token;
}

async function createOrder(product) {
  const access_token = await generateAccessToken();
  const response = await axios({
    url: `${process.env.PAYPAL_BASE_URL}/v2/checkout/orders`,
    method: "post",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${access_token}`,
    },
    data: JSON.stringify({
      intent: "CAPTURE",
      payment_source: {
        paypal: {
          experience_context: {
            shipping_preference: "NO_SHIPPING",
            user_action: "PAY_NOW",
            brand_name: product.name,
            return_url: `${process.env.BASE_URL}/complete-order`,
            cancel_url: `${process.env.BASE_URL}/cancel-order`,
          },
        },
      },
      purchase_units: [
        {
          items: [
            {
              name: product.name,
              description: product.description,
              quantity: 1,
              unit_amount: {
                currency_code: "USD",
                value: product.price,
              },
            },
          ],
          amount: {
            currency_code: "USD",
            value: product.price,
            breakdown: {
              item_total: {
                currency_code: "USD",
                value: product.price,
              },
            },
          },
        },
      ],
    }),
  });
  return response.data.links.find((link) => link.rel === "payer-action").href;
}
async function capturePayment(OrderId) {
  const access_token = await generateAccessToken();

  const response = await axios({
    url: `${process.env.PAYPAL_BASE_URL}/v2/checkout/orders/${OrderId}/capture`,
    method: "post",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${access_token}`,
    },
  });
  return response.data;
}

module.exports = { createOrder, capturePayment };
