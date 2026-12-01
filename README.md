This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Staff operations portal

Staff sign in or apply at `/agent`. Each staff member creates an account with their own email and password, verifies their email, then waits for an administrator to approve the account in the Admin dashboard's Agents section. Staff accounts require individual credentials; there is no shared staff password.

The application collects a phone number, WhatsApp number, service area, date of birth, emergency contact, bank payout details, and an optional profile photo. The agent and admins can view these details; other staff and customers cannot. Profile photos are stored in a private Supabase bucket and served through authenticated endpoints.

Approved staff can see and update city orders, coordinate vendor and rider handoffs, and assign approved riders. They cannot confirm payments, delete orders, change the catalog or vendors, or manage accounts. Riders sign in separately and can update delivery milestones only for orders assigned to them. Delivered orders are available in the staff dashboard's Delivered view.

For existing Supabase databases, apply `supabase/agent-accounts-order-audit.sql`, then `supabase/agent-profile-kyc.sql`, before deploying the agent profile update. New databases should use the current `supabase/catalog-products.sql` followed by those migrations. Configure `ADMIN_SESSION_SECRET` and `RESEND_API_KEY`; set `NEXT_PUBLIC_SITE_URL` to the canonical production origin for verification links. Order status changes are recorded with the acting admin, staff member, rider, or payment system. If staff correct a rider's status update, they must provide a reason.

## Welcome emails

Customer signups, new vendor records, and rider applications send role-specific welcome messages through Resend. Set `RESEND_API_KEY` in the local environment and in the production deployment environment, and verify the `chophub.ng` domain in Resend for the configured sender `hello@chophub.ng`. Email delivery for customer/vendor/rider welcomes is best-effort; staff signup requires a verification email to be delivered before the applicant can verify their address. Vendor welcome emails use the owner email in the vendor onboarding details; rider signup requires an email address.

For existing Supabase databases, apply `supabase/rider-auth.sql` to add the rider email column before deploying the updated rider signup flow. New database setups should use the updated `supabase/catalog-products.sql` schema as well.

## Vendor self-signup

For existing Supabase databases, apply `supabase/vendor-self-signup.sql` after `supabase/catalog-products.sql` and `supabase/vendor-onboarding.sql`. Applicants can submit at `/vendor/signup`; submissions remain pending until an admin reviews them in the Vendors section. Approval creates an inactive vendor record for staff to finish configuring before activation. Vendor welcome emails use `RESEND_API_KEY` when configured.

## Earnings ledger

For existing Supabase databases, first apply `supabase/earnings-ledger.sql` after `supabase/catalog-products.sql`, `supabase/checkout-delivery.sql`, `supabase/rider-auth.sql`, `supabase/vendor-onboarding.sql`, `supabase/vendor-self-signup.sql`, and `supabase/agent-accounts-order-audit.sql`. Then apply `supabase/vendor-cash-flow-reconciliation.sql` before deploying the matching application update. The admin Operations section records the actual customer receipt and the vendor-confirmed charge per order/vendor. The Earnings ledger section records one actual end-of-day payout per vendor, with the bank reference. Agent commissions and rider delivery earnings remain based on completed, paid orders. Vendor, rider, and agent portals show their own ledger balances and activity.

Verified Paystack payments record the actual transaction amount automatically. For bank transfers, an admin enters the amount received and can confirm only a full payment matching the order total. Vendor charges must be entered from the amount confirmed by the vendor; ChopHub does not deduct a vendor fee. Existing vendor earnings from the old customer-price model are preserved, labeled as legacy estimates, and excluded from vendor balances. Admins must transfer funds outside the site first, then record the actual payout using its bank reference; the ledger does not initiate payments. Vendor charges and payouts are not spendable wallet funds.

## Cooked food vendor pricing

For existing Supabase databases, apply `supabase/vendor-meal-pricing.sql` to enable vendor-specific cooked meal and add-on prices. In the Admin dashboard, open Vendors, expand a vendor, assign Rice & Stew, then set that vendor's Parboiled Beans price under Protein & side prices. The default is ₦500 per portion when no vendor override is entered. Rice & Stew must also be enabled in Availability before customers can order it.

## Order review

In the admin Orders section, **Needs review** lists cancelled unpaid orders, unpaid pending orders older than 24 hours, and orders with explicit `[TEST]` or `[SPAM]` markers (or an exact Test/Spam customer name). These are review flags only; nothing is deleted automatically. An admin must confirm deletion by typing the order ID, and paid orders are never eligible for deletion. Cancelled orders are excluded from Active Orders and remain available in History / cancelled until reviewed.

## Product options and subcategories

To save product subcategories and custom sizes or varieties, apply the updated `supabase/catalog-products.sql` in the Supabase SQL editor. Admins can then add subcategories and named options with individual prices from the Products section. Custom options replace the automatic grocery size suggestions for that product.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
