# Blue Ribbon Processing — Website Setup Guide

## What's Been Built

A complete, professional website with:
- Homepage (hero, featured products, mission statement, bulk buying section)
- Beef Products page (all cuts + bulk options)
- Pork Products page (all cuts + bulk options)
- About page
- Contact page (with Netlify form that emails you)
- Shopping Cart (with free shipping progress bar)
- Order Success page
- Stripe checkout integration (secure hosted payment)

---

## Step 1 — Test the Site Right Now (No Setup Required)

Just open the `index.html` file in your browser to preview everything.
Cart, products, and navigation all work immediately.
*(Stripe checkout requires deployment — see Step 3)*

---

## Step 2 — Add Your Logo

1. Drop your logo file into the `assets/` folder
2. Name it exactly: **`logo.png`** (or change the `src` in the HTML files)
3. Done — it will appear in the navbar and footer automatically

---

## Step 3 — Deploy to Netlify (Free)

This makes the site live at your domain and activates Stripe checkout.

### A) Create a free Netlify account
Go to https://netlify.com and sign up (free)

### B) Deploy your site
1. Drag and drop the entire `blue-ribbon-processing` folder onto Netlify's dashboard
   — OR —
   Connect it to a GitHub repo for automatic deploys

### C) Set your Stripe secret key
1. Go to https://dashboard.stripe.com and create a free account
2. In **Stripe Dashboard** → **Developers** → **API Keys**, copy your **Secret key**
3. In **Netlify Dashboard** → your site → **Site Settings** → **Environment Variables**
4. Add: `STRIPE_SECRET_KEY` = paste your Stripe secret key

### D) Update your Stripe Publishable Key (for the frontend)
1. In `assets/cart.js`, line 6, replace:
   ```
   'pk_test_YOUR_PUBLISHABLE_KEY_HERE'
   ```
   with your actual Stripe **publishable key** (starts with `pk_live_` or `pk_test_`)

### E) Configure order notification email in Stripe
1. Stripe Dashboard → **Settings** → **Emails**
2. Make sure email notifications are turned on for your Stripe account (blueribbonprocessing@gmail.com)
3. Stripe automatically sends order confirmation emails to both you and the customer

---

## Step 4 — Connect Your Domain (blue-ribbon-processing.com)

1. In Netlify Dashboard → your site → **Domain Settings** → **Add custom domain**
2. Type: `blue-ribbon-processing.com`
3. Follow Netlify's instructions to update your DNS records at your domain registrar
   (Usually just changing 2 values — takes ~10 minutes, goes live within 24 hours)
4. Netlify provides free SSL (https) automatically

---

## Step 5 — Go Live with Real Payments

Once everything is tested:
1. In Stripe Dashboard → toggle from **Test mode** to **Live mode**
2. Copy your live secret key → update the Netlify env variable
3. Copy your live publishable key → update `assets/cart.js`

---

## Updating Prices & Products

All product info is in the HTML files. To change a price:
- Open `beef.html` or `pork.html`
- Find the product card
- Update `data-product-price="XX.XX"` and the displayed `$XX.XX` text

To add a new product, copy any existing product card block and update the values.

---

## Contact Form

The contact form uses Netlify Forms (free, built-in).
After deployment, form submissions will appear in:
**Netlify Dashboard** → your site → **Forms**

To get email notifications for contact form submissions:
**Netlify Dashboard** → your site → **Forms** → **Form notifications** → add email

---

## Need Help?

Call or email Blue Ribbon Processing:
- Phone: (423) 676-3005
- Email: blueribbonprocessing@gmail.com
