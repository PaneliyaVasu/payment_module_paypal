require("dotenv").config();
const paypal = require("./services/paypal");
const express = require("express");
const app = express();
app.use(express.urlencoded({ extended: true }));
const port = 3000;

app.set("view engine", "ejs");

app.get("/", (req, res) => {
  return res.render("index");
});

app.post("/pay", async (req, res) => {
  try {
    const product = {
      name: req.body.name,
      description: req.body.description,
      price: req.body.price,
    };
    const url = await paypal.createOrder(product);
    res.redirect(url);
  } catch (error) {
    res.send("Error", error);
  }
});

app.get("/complete-order", async (req, res) => {
  try {
    const captureData = await paypal.capturePayment(req.query.token);

    // 1️⃣ Verify payment
    if (captureData.status !== "COMPLETED") {
      return res.status(400).send("Payment not completed");
    }

    // 2️⃣ Extract details
    const capture = captureData.purchase_units[0].payments.captures[0];

    const order = {
      paypalOrderId: captureData.id,
      transactionId: capture.id,
      amount: capture.amount.value,
      currency: capture.amount.currency_code,
      payerEmail: captureData.payer.email_address,
      status: capture.status,
      createdAt: new Date(),
    };
    res.render("success", { order });
  } catch (error) {
    res.send("Error", error);
  }
});

app.get("/cancel-order", (req, res) => {
  return res.redirect("/");
});

app.listen(port, () => console.log(`Example app listening on port ${port}!`));
