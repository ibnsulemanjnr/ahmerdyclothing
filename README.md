# Ahmerdy Clothing

Online store for ready-made wear, fabrics, caps and shoes, with an admin dashboard.

## Run the demo on this computer

Needs Node 20+ and PostgreSQL running on `localhost:5432`.

```bash
npm install
npm run setup:local
npm run demo
```

Open <http://localhost:3001>. On the sign-in page (and at checkout) use the demo buttons to
enter as **store owner** (admin) or as a **customer**. No passwords, Google keys or cloud accounts needed.

### A walk-through for the client

1. Home page, then Shop. Open a product and add it to the bag as a visitor.
2. Go to checkout, sign in as the demo customer, and place a pay-on-delivery order.
3. Sign out, sign in as admin and open the dashboard.
4. Products → Add product: pick photos from the device, set price and stock, publish.
5. Share the new product (Facebook, WhatsApp, X and others).
6. Orders: move the new order to Processing, Shipped, then Delivered. Check Reports.

Social networks cannot read a `localhost` address, so link previews and ads only work once
the site is hosted.

`npm run setup:local` is safe to repeat. To start again from clean sample data:

```bash
dropdb ahmerdy && createdb ahmerdy && npm run setup:local
```

## Before the client's real launch

- **Contacts**: the email, phone and address are placeholders. Set `NEXT_PUBLIC_CONTACT_*`,
  or edit `apps/web/lib/brand.ts` (brand name, tagline and colours live there too).
- **Photos**: everything in `apps/web/public/demo` is placeholder artwork. Replace it with the
  client's own photography.
- **Policies**: ask the client to confirm the delivery, returns and FAQ wording, and the
  delivery fees in the database.
- **Logo**: `apps/web/public/brand` and `apps/web/app/icon.svg` hold a draft logo.

## Hosting

1. Create a PostgreSQL database and set the variables from `.env.example`.
   Do **not** set `DEMO_MODE`.
2. `npm ci && npm run prisma:generate && npm run db:deploy && npm run db:seed && npm run build`
   then `npm start`. Without demo mode the seed adds only the admin, categories and delivery
   methods.
3. **Google sign-in**: Google Cloud Console → Credentials → OAuth client ID (Web). Redirect
   URI: `https://YOUR-DOMAIN/api/auth/google/callback`.
4. **Email sign-in links**: create a Resend key and verify the sending domain.
5. **Cloudflare R2**: create a bucket, an API token (Object Read & Write, that bucket only) and
   a public domain. Add this CORS policy to the bucket so photos upload from the browser:

   ```json
   [
     {
       "AllowedOrigins": ["https://YOUR-DOMAIN"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"]
     }
   ]
   ```

6. **Ads**: in Meta Commerce Manager add a data feed pointing to
   `https://YOUR-DOMAIN/feeds/meta-catalog.xml`.

Checkout currently offers pay on delivery only.
