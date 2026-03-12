const express = require('express');
const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { db } = require('../db/database');

router.post('/stripe', async (req, res) => {
  let event;
  try {
    if (process.env.STRIPE_WEBHOOK_SECRET) { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET); }
    else { event = JSON.parse(req.body.toString()); }
  } catch (e) { return res.status(400).send('Webhook Error'); }

  if (event.type === 'checkout.session.completed') {
    const s = event.data.object;
    const email = s.customer_email || s.customer_details?.email;
    if (email) db.prepare('UPDATE users SET plan=?,stripe_customer_id=?,stripe_subscription_id=? WHERE email=?').run(s.metadata?.plan||'starter', s.customer, s.subscription, email);
  } else if (event.type === 'customer.subscription.deleted') {
    db.prepare("UPDATE users SET plan='free' WHERE stripe_subscription_id=?").run(event.data.object.id);
  }
  res.json({ received: true });
});

router.post('/create-checkout', async (req, res) => {
  try {
    const { plan, email } = req.body;
    const prices = { starter: 900, growth: 2900, pro: 4900 };
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'], mode: 'subscription', customer_email: email, metadata: { plan },
      line_items: [{ price_data: { currency: 'usd', product_data: { name: 'LedgrAI ' + plan.charAt(0).toUpperCase() + plan.slice(1) }, recurring: { interval: 'month' }, unit_amount: prices[plan] || 900 }, quantity: 1 }],
      success_url: (process.env.APP_URL || 'https://ledgrai.up.railway.app') + '/dashboard?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: (process.env.APP_URL || 'https://ledgrai.up.railway.app') + '/#pricing',
    });
    res.json({ url: session.url });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
