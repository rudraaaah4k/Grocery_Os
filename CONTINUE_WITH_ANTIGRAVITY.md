# GroceryOS — Continuation Prompt for Antigravity (or any AI coding agent)

## How to use this file
Paste this entire document as your first message to Antigravity (or Claude Code, Cursor, etc.) in a fresh project folder. It contains the full product spec, architecture, data model, and a phase-by-phase feature log of a Grocery Store Management SaaS that was already designed and partially built across 12 development phases. Ask the agent to scaffold the project from Phase 1 and implement phases in order, using this document as the single source of truth. Everything below reflects real decisions already made — don't re-litigate them unless something is genuinely wrong.

---

## 1. Product summary

**GroceryOS** is a commercial, multi-tenant-capable Grocery Store Management Platform sold to local grocery stores. Customers browse products, place pickup/delivery orders, and manage their account. Shopkeepers manage products, pricing, stock, expiry, customers, coupons, reports, and orders through a professional admin dashboard.

Build it like a real SaaS product — no placeholder pages, everything scalable and production-quality.

## 2. Tech stack

**Frontend:** React + Vite + TypeScript + Tailwind CSS + shadcn/ui-style components (hand-built, not the CLI) + Framer Motion + React Router
**Backend:** Node.js + Express + TypeScript
**Database:** PostgreSQL + Prisma ORM
**Auth:** Custom JWT (access + refresh), built on Auth.js-compatible Prisma models so OAuth can layer in later
**Deployment targets:** Vercel (frontend), Railway (backend), Neon (Postgres)

## 3. Design system (frontend)
- Palette: "market crate" — awning green primary, citrus/mango accent, butcher-stamp red for sale badges/destructive actions, warm cream-green background (`#F6F5EF` light / `#0F1A14` dark night-market), all as CSS variables in HSL for light/dark mode
- Typography: **Fraunces** (display/headings), **Inter** (body/UI), **JetBrains Mono** (prices, order numbers, receipt-style data)
- Signature component: a "price-tag" clip-path badge (like a physical price tag with a punch hole) used for sale badges, hero cards, etc.
- Fully responsive, dark mode via `.dark` class + `next-themes`-style toggle, accessible (focus rings, aria labels), SEO meta tags + OG tags on `index.html`

## 4. Monorepo structure
```
groceryos/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── seed.ts
│   │   └── provision-store.ts       (Phase 7 — onboard a new store tenant)
│   ├── src/
│   │   ├── config/     (env, prisma, logger, sentry, razorpay, cloudinary, googleAuth)
│   │   ├── controllers/  (+ controllers/admin/ subfolder)
│   │   ├── middleware/  (auth, errorHandler, rateLimit, upload)
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── tests/            (Vitest + Supertest integration tests, Phase 8+)
│   ├── openapi.yaml       (Phase 8 — full API spec, served at /api/docs)
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/ (ui/, layout/, landing/, admin/)
│   │   ├── pages/ (auth/, admin/)
│   │   ├── context/ (AuthContext, ThemeContext, CartContext, WishlistContext)
│   │   ├── hooks/, lib/, types/
│   ├── .env.example
│   └── package.json
├── .github/workflows/ci.yml
└── README.md
```

## 5. Full Prisma data model
This is the authoritative schema — implement it exactly, it already reflects every phase's needs:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role { ADMIN STAFF CUSTOMER }
enum OrderStatus { PENDING CONFIRMED PACKING READY_FOR_PICKUP COMPLETED CANCELLED }
enum OrderType { PICKUP DELIVERY }
enum PaymentStatus { UNPAID PAID REFUNDED FAILED }
enum CouponType { PERCENTAGE FLAT }
enum StockMovementType { RESTOCK SALE ADJUSTMENT DAMAGED EXPIRED RETURN }
enum AnnouncementAudience { ALL CUSTOMERS STAFF }

model User {
  id                String    @id @default(cuid())
  name              String
  email             String    @unique
  emailVerified     DateTime?
  passwordHash      String?
  phone             String?
  avatarUrl         String?
  role              Role      @default(CUSTOMER)
  isActive          Boolean   @default(true)

  // Multi-tenancy (Phase 7): scopes ADMIN/STAFF to one store. Null = legacy/
  // unmigrated, falls back to "the first store" (see utils/store.ts pattern).
  storeId           String?
  store             Store?    @relation(fields: [storeId], references: [id])

  // Fine-grained staff permissions (Phase 12): empty array = full access
  // (the default/legacy behavior). Non-empty = restricted to those modules.
  permissions       String[]  @default([])

  twoFactorSecret   String?
  twoFactorEnabled  Boolean   @default(false)

  addresses         Address[]
  orders            Order[]
  reviews           Review[]
  stockMovements    StockMovement[]  @relation("StockMovementActor")
  passwordResets    PasswordResetToken[]
  verificationTokens VerificationToken[]
  sessions          Session[]
  accounts          Account[]
  auditLogs         AuditLog[]
  wishlistItems     WishlistItem[]
  recurringOrders   RecurringOrder[]

  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([role])
  @@index([storeId])
  @@map("users")
}

// Auth.js-compatible OAuth account link (Phase 11: Google Sign-In)
model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@unique([provider, providerAccountId])
  @@map("accounts")
}

// Doubles as refresh-token tracking (Phase 11): sessionToken = jti embedded
// in the refresh JWT. Checking this row on every /auth/refresh is what makes
// "sign out of this device" / "sign out everywhere" actually work.
model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  userAgent    String?
  ipAddress    String?
  createdAt    DateTime @default(now())
  lastUsedAt   DateTime @default(now())
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@map("sessions")
}

model VerificationToken {
  id         String   @id @default(cuid())
  identifier String
  token      String   @unique
  expires    DateTime
  userId     String?
  user       User?    @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt  DateTime @default(now())
  @@unique([identifier, token])
  @@map("verification_tokens")
}

model PasswordResetToken {
  id        String   @id @default(cuid())
  token     String   @unique
  userId    String
  expires   DateTime
  usedAt    DateTime?
  user User @relation(fields: [userId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  @@index([userId])
  @@map("password_reset_tokens")
}

model Address {
  id           String   @id @default(cuid())
  userId       String
  label        String   @default("Home")
  line1        String
  line2        String?
  city         String
  state        String
  postalCode   String
  country      String   @default("IN")
  isDefault    Boolean  @default(false)
  owner        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  orders       Order[]
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt
  @@index([userId])
  @@map("addresses")
}

model Store {
  id              String   @id @default(cuid())
  name            String
  slug            String   @unique
  description     String?  @db.Text
  logoUrl         String?
  bannerUrl       String?
  email           String?
  phone           String?
  addressLine1    String?
  addressLine2    String?
  city            String?
  state           String?
  postalCode      String?
  country         String   @default("IN")
  currency        String   @default("INR")
  timezone        String   @default("Asia/Kolkata")
  isPickupEnabled   Boolean @default(true)
  isDeliveryEnabled Boolean @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  staffMembers    User[]
  settings        StoreSettings?
  timings         StoreTiming[]
  categories      Category[]
  products        Product[]
  orders          Order[]
  coupons         Coupon[]
  announcements   Announcement[]
  testimonials    Testimonial[]
  recurringOrders RecurringOrder[]
  @@map("stores")
}

model StoreSettings {
  id                  String  @id @default(cuid())
  storeId             String  @unique
  store               Store   @relation(fields: [storeId], references: [id], onDelete: Cascade)
  taxPercent          Decimal @default(0) @db.Decimal(5, 2)
  lowStockThreshold   Int     @default(10)
  expiryAlertDays     Int     @default(7)
  allowGuestCheckout  Boolean @default(false)
  maintenanceMode     Boolean @default(false)
  theme               String  @default("system")
  socialLinks         Json?
  metaTitle           String?
  metaDescription     String?
  updatedAt           DateTime @updatedAt
  @@map("store_settings")
}

model StoreTiming {
  id        String   @id @default(cuid())
  storeId   String
  store     Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  dayOfWeek Int
  openTime  String
  closeTime String
  isClosed  Boolean  @default(false)
  @@unique([storeId, dayOfWeek])
  @@map("store_timings")
}

model Announcement {
  id        String               @id @default(cuid())
  storeId   String
  store     Store                @relation(fields: [storeId], references: [id], onDelete: Cascade)
  title     String
  message   String               @db.Text
  audience  AnnouncementAudience @default(ALL)
  isActive  Boolean              @default(true)
  startsAt  DateTime?
  endsAt    DateTime?
  createdAt DateTime             @default(now())
  updatedAt DateTime             @updatedAt
  @@index([storeId, isActive])
  @@map("announcements")
}

model Testimonial {
  id         String   @id @default(cuid())
  storeId    String
  store      Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  customerName String
  customerRole  String?
  avatarUrl     String?
  rating        Int     @default(5)
  message       String  @db.Text
  isPublished   Boolean @default(true)
  createdAt     DateTime @default(now())
  @@map("testimonials")
}

model Category {
  id          String     @id @default(cuid())
  storeId     String
  store       Store      @relation(fields: [storeId], references: [id], onDelete: Cascade)
  name        String
  slug        String
  description String?
  imageUrl    String?
  isFeatured  Boolean    @default(false)
  isActive    Boolean    @default(true)
  sortOrder   Int        @default(0)
  parentId    String?
  parent      Category?  @relation("CategoryToSubcategory", fields: [parentId], references: [id])
  children    Category[] @relation("CategoryToSubcategory")
  products    Product[]
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  @@unique([storeId, slug])
  @@index([storeId, isActive])
  @@map("categories")
}

model Product {
  id              String   @id @default(cuid())
  storeId         String
  store           Store    @relation(fields: [storeId], references: [id], onDelete: Cascade)
  categoryId      String?
  category        Category? @relation(fields: [categoryId], references: [id])
  name            String
  slug            String
  description     String?  @db.Text
  sku             String?
  barcode         String?
  unit            String   @default("pc")
  price           Decimal  @db.Decimal(10, 2)
  compareAtPrice  Decimal? @db.Decimal(10, 2)
  costPrice       Decimal? @db.Decimal(10, 2)
  imageUrl        String?
  images          String[] @default([])
  isFeatured      Boolean  @default(false)
  isActive        Boolean  @default(true)
  tags            String[] @default([])
  inventory       Inventory?
  stockMovements  StockMovement[]
  orderItems      OrderItem[]
  reviews         Review[]
  wishlistedBy    WishlistItem[]
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt
  @@unique([storeId, slug])
  @@index([storeId, isActive])
  @@index([storeId, categoryId])
  @@map("products")
}

model Review {
  id        String   @id @default(cuid())
  productId String
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  rating    Int
  comment   String?  @db.Text
  isPublished Boolean @default(true)
  createdAt DateTime @default(now())
  @@index([productId])
  @@map("reviews")
}

model Inventory {
  id               String    @id @default(cuid())
  productId        String    @unique
  product          Product   @relation(fields: [productId], references: [id], onDelete: Cascade)
  quantityInStock  Int       @default(0)
  reservedQuantity Int       @default(0)
  reorderLevel     Int       @default(10)
  batchNumber      String?
  expiryDate       DateTime?
  location         String?
  updatedAt        DateTime  @updatedAt
  @@map("inventory")
}

model StockMovement {
  id          String            @id @default(cuid())
  productId   String
  product     Product           @relation(fields: [productId], references: [id], onDelete: Cascade)
  type        StockMovementType
  quantity    Int
  reason      String?
  reference   String?
  actorId     String?
  actor       User?             @relation("StockMovementActor", fields: [actorId], references: [id])
  createdAt   DateTime          @default(now())
  @@index([productId])
  @@map("stock_movements")
}

model Order {
  id              String        @id @default(cuid())
  orderNumber     String        @unique
  storeId         String
  store           Store         @relation(fields: [storeId], references: [id], onDelete: Cascade)
  userId          String?
  user            User?         @relation(fields: [userId], references: [id])
  // Guest checkout (Phase 9) — only set when userId is null
  guestName       String?
  guestEmail      String?
  guestPhone      String?
  addressId       String?
  address         Address?      @relation(fields: [addressId], references: [id])
  status          OrderStatus   @default(PENDING)
  type            OrderType     @default(PICKUP)
  paymentStatus   PaymentStatus @default(UNPAID)
  paymentMethod   String?
  paymentReference String?      // Razorpay order/payment id (Phase 4/9)
  subtotal        Decimal       @db.Decimal(10, 2)
  discountTotal   Decimal       @default(0) @db.Decimal(10, 2)
  taxTotal        Decimal       @default(0) @db.Decimal(10, 2)
  grandTotal      Decimal       @db.Decimal(10, 2)
  couponId        String?
  coupon          Coupon?       @relation(fields: [couponId], references: [id])
  customerNote    String?       @db.Text
  internalNote    String?       @db.Text
  pickupSlot      DateTime?
  items           OrderItem[]
  createdAt       DateTime      @default(now())
  updatedAt       DateTime      @updatedAt
  @@index([storeId, status])
  @@index([userId])
  @@map("orders")
}

model OrderItem {
  id          String   @id @default(cuid())
  orderId     String
  order       Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  productId   String
  product     Product  @relation(fields: [productId], references: [id])
  productName String
  unitPrice   Decimal  @db.Decimal(10, 2)
  quantity    Int
  lineTotal   Decimal  @db.Decimal(10, 2)
  @@index([orderId])
  @@map("order_items")
}

model Coupon {
  id             String     @id @default(cuid())
  storeId        String
  store          Store      @relation(fields: [storeId], references: [id], onDelete: Cascade)
  code           String
  description    String?
  type           CouponType @default(PERCENTAGE)
  value          Decimal    @db.Decimal(10, 2)
  minOrderValue  Decimal?   @db.Decimal(10, 2)
  maxDiscount    Decimal?   @db.Decimal(10, 2)
  usageLimit     Int?
  usageCount     Int        @default(0)
  perUserLimit   Int?
  isActive       Boolean    @default(true)
  startsAt       DateTime?
  expiresAt      DateTime?
  orders         Order[]
  createdAt      DateTime   @default(now())
  updatedAt      DateTime   @updatedAt
  @@unique([storeId, code])
  @@index([storeId, isActive])
  @@map("coupons")
}

// Recurring orders / subscriptions (Phase 6)
model RecurringOrder {
  id            String    @id @default(cuid())
  userId        String
  user          User      @relation(fields: [userId], references: [id], onDelete: Cascade)
  storeId       String
  store         Store     @relation(fields: [storeId], references: [id], onDelete: Cascade)
  label         String
  items         Json      // [{ productId, quantity }]
  frequencyDays Int       // 7 | 14 | 30
  orderType     OrderType @default(PICKUP)
  addressId     String?
  isActive      Boolean   @default(true)
  nextRunAt     DateTime
  lastRunAt     DateTime?
  lastOrderId   String?
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  @@index([userId])
  @@index([isActive, nextRunAt])
  @@map("recurring_orders")
}

model WishlistItem {
  id        String   @id @default(cuid())
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  productId String
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())
  @@unique([userId, productId])
  @@index([userId])
  @@map("wishlist_items")
}

model AuditLog {
  id        String   @id @default(cuid())
  userId    String?
  user      User?    @relation(fields: [userId], references: [id])
  action    String
  entity    String
  entityId  String?
  metadata  Json?
  ipAddress String?
  createdAt DateTime @default(now())
  @@index([userId])
  @@index([entity, entityId])
  @@map("audit_logs")
}
```

## 6. Phase-by-phase feature log (build in this order)

### Phase 1 — Foundation
- Auth: signup, login, forgot/reset password, protected routes, role-based (ADMIN/STAFF/CUSTOMER), JWT access token (15min) + httpOnly refresh cookie (7 days)
- Full schema above (start with the core models; add the rest as later phases need them)
- Landing page: Navbar, Hero, Categories, Featured Products, Store Features, Testimonials, Contact, Store Timing, Footer — dark mode, responsive, skeleton loading, toast notifications (sonner)
- Admin panel shell: Sidebar + Header layout, Dashboard Home with live counts, empty-but-polished placeholder pages for Products/Orders/Inventory/Customers/Reports/Coupons/Settings
- Seed script: demo store "Fresh Mart", 6 categories, 15 products, admin + customer demo logins, testimonials, one announcement, one coupon

### Phase 2 — Full CRUD + commerce binding
- Admin: full CRUD for Products (+ Categories tab), Inventory (stock adjust + movement log), Orders (status pipeline), Customers (search + activate/deactivate), Coupons, Settings (profile/preferences/hours)
- Customer: cart (localStorage-backed React context), full checkout flow (`POST /orders/checkout`) that atomically creates the order, decrements stock, logs a `StockMovement`, coupon validation endpoint, order confirmation/detail page, order history on `/account`

### Phase 3 — Reports, product pages, reviews, notifications
- Admin Reports: revenue-over-time chart (Recharts, lazy-loaded — it's a heavy dependency, code-split it), top products, CSV export of orders, dashboard "recent activity" wired to real data
- Customer: product detail pages (`/products/:slug`) with related products + reviews (only purchasers of a COMPLETED order can review — enforce server-side), customer self-cancel for PENDING/CONFIRMED orders (releases stock)
- Order confirmation + status-update emails (dev-console-log fallback mailer if SMTP isn't configured — see "opt-in integration pattern" below)

### Phase 4 — Payments, delivery, addresses, team
- Razorpay online payment option at checkout alongside COD — create a Razorpay order tied to the app's Order, verify payment client-side via `/orders/verify-payment` (HMAC signature check)
- Customer address book (the `Address` model), Pickup vs Delivery choice at checkout when `Store.isDeliveryEnabled`
- Admin team management: invite STAFF/ADMIN by email (temp password emailed + returned in response for local dev), role change, activate/deactivate (can't deactivate/demote yourself)

### Phase 5 — Wishlist, reorder, SMS, customer analytics
- Wishlist (heart icon, `/wishlist` page)
- One-click reorder from order history — server re-validates stock, skips unavailable items with a clear message rather than failing the whole thing
- SMS notifications via Twilio, same opt-in pattern as email — order confirmation + key status changes
- Reports: new-vs-returning customers, top customers by spend

### Phase 6 — Recurring orders + cohort retention
- `RecurringOrder` subscriptions: "make this recurring" (weekly/biweekly/monthly) from any past order, manage at `/subscriptions` (pause/resume/cancel)
- **No in-process cron** — a `POST /internal/process-recurring-orders` endpoint (protected by `X-Internal-Secret` header matching `INTERNAL_CRON_SECRET`) is meant to be triggered by an external scheduler (Railway cron, GitHub Actions schedule, etc.). Document this clearly — it's a deliberate architecture choice for a stateless API, not an oversight.
- Reports: monthly cohort retention (% of each signup-month cohort that ordered again in months 1/2/3) via raw SQL `date_trunc` query

### Phase 7 — Real multi-tenant backend (NOT frontend)
- `User.storeId` scopes every admin action through `getStoreIdForUser(req.user)` — replace every "first store" assumption in admin controllers
- **Critical correctness requirement**: every admin lookup-by-id (get/update/delete single records — products, categories, coupons, orders, inventory adjustments) MUST verify the record belongs to the requester's resolved store, not just filter lists. This was a real bug found via testing in the original build — don't repeat it. Write a cross-tenant test for every such endpoint (Admin B cannot read/edit/delete Admin A's records).
- Customer records are global (one login can shop at any store) — but admin customer-management endpoints should only surface customers who've actually ordered from *that* admin's store (`orders: { some: { storeId } }`), not every customer on the platform
- `getStoreBySlugOrDefault(slug?)` for public/checkout routes — optional `?store=<slug>` query param / `storeSlug` body field, defaulting to "the first store" so single-tenant deployments are unaffected
- `prisma/provision-store.ts` CLI script to onboard a new store tenant + its first admin in one step
- **Explicitly out of scope for this phase**: frontend store-switcher UI, subdomain/path-based routing, per-store branding on the storefront. The backend supports multi-tenancy; the React app still assumes one store everywhere. Flag this honestly rather than overstating it.

### Phase 8 — Testing, CI, logging, monitoring, API docs
- Vitest + Supertest integration tests against a **real Postgres database** (not mocked Prisma) — `tests/setup.ts` truncates all tables between tests via `$transaction` of raw `DELETE FROM` statements; `tests/fixtures.ts` for creating test stores/users/products
- Minimum test coverage: auth (signup/login/token validation), checkout (stock math, over-order rejection, coupon apply/reject, cancellation stock release, cross-user order access), admin role/permission boundaries, multi-tenant isolation
- GitHub Actions CI (`.github/workflows/ci.yml`): Postgres service container, `prisma generate` + `migrate deploy`, typecheck (app AND tests via a separate `tsconfig.test.json`), run tests, build frontend
- Structured logging: replace `morgan`/`console.log` with `pino` + `pino-http` (JSON in prod, pretty in dev, redact `Authorization`/cookies/passwords)
- Sentry error monitoring, opt-in via `SENTRY_DSN`
- `openapi.yaml` hand-maintained spec, served as Swagger UI at `/api/docs` via `swagger-ui-express` + `js-yaml`

### Phase 9 — Payment reliability, refunds, guest checkout
- Razorpay **webhook** (`POST /webhooks/razorpay`) for server-side payment reconciliation — closes the gap where client-driven verification alone can leave an order stuck UNPAID if the tab closes mid-payment. Verify via `X-Razorpay-Signature` HMAC over the **raw** request body (capture raw bytes in `express.json({ verify })`, since body-parser normally discards them). Must be idempotent (Razorpay retries delivery). Subscribe to `payment.captured`, `payment.failed`, `refund.processed`.
- Admin refund flow (`POST /admin/orders/:id/refund`) — full or partial, via Razorpay's refund API, rejects unpaid/COD orders correctly
- Guest checkout: `Store.settings.allowGuestCheckout` actually wired up — pickup-only (no saved-address book for a guest), `guestName`/`guestEmail`/`guestPhone` on the Order, no account created, `GET /orders/guest/:orderNumber?email=...` for guests to check status later (identity = knowing both the unguessable order number and the email)

### Phase 10 — Missing admin screens, image upload, bulk CSV
- Full CRUD admin UI for Announcements and Testimonials (they drove the landing page since Phase 1 but had no admin screen — a database query was the only way to manage them)
- Image upload: Cloudinary opt-in via `CLOUDINARY_URL`, **local-disk fallback** (`backend/uploads/`, served at `/uploads`) when unset so it works with zero cloud config locally. Reusable `<ImageUpload>` component wired into product form, testimonial form, store logo/banner.
- Bulk product CSV export/import — **same column format both ways** so "export → edit in spreadsheet → re-import" works as a real round-trip, not just a one-way dump. Match existing products by name (case-insensitive) and update in place rather than duplicating; auto-create unmatched categories; per-row error reporting so one bad row doesn't sink a 500-row import; cap at 1000 rows.
- **Bug to avoid**: don't reuse the image-upload multer instance for CSV uploads — it filters by image MIME type and will reject every CSV. Use a separate multer instance for CSV.

### Phase 11 — Auth hardening
- Email verification: sent on signup, **advisory not blocking** (you can use the app before verifying — a dismissible banner nags with a resend button). `POST /auth/verify-email`, `POST /auth/resend-verification`.
- **Real, revocable sessions**: refresh tokens were stateless JWTs before this (unrevocable until expiry). Every login/signup/OAuth/2FA-completion now creates a `Session` row; the refresh JWT's `jti` claim references it; `/auth/refresh` checks the session still exists (not just that the signature is valid) — this is what makes revocation actually work. `/account → Security` lists active sessions (device/last-active) with per-device sign-out + "sign out everywhere else." Password reset revokes all sessions.
- TOTP 2FA (`otpauth` + `qrcode` libraries, no external SMS/push service): setup returns a QR code, **must be confirmed with a valid code before actually enabling** (an unconfirmed secret shouldn't silently protect nothing while looking active). Login returns `{ requiresTwoFactor: true, challenge }` instead of a session when enabled; a separate 5-minute single-purpose challenge JWT (different secret/claim than access or refresh tokens) completes login via `POST /auth/login/2fa`. Disable requires password confirmation.
- Google Sign-In via Google Identity Services (frontend gets an ID token directly, no redirect flow) — backend verifies server-side with `google-auth-library`, opt-in via `GOOGLE_CLIENT_ID`/`VITE_GOOGLE_CLIENT_ID`, links to an existing password account by email rather than duplicating.

### Phase 12 — Fine-grained staff permissions
- `User.permissions: String[]` — fixed set of 8 keys: `PRODUCTS, ORDERS, INVENTORY, CUSTOMERS, COUPONS, MARKETING, REPORTS, SETTINGS` (categories share PRODUCTS; announcements+testimonials share MARKETING, matching the UI grouping)
- **Empty array = unrestricted/full access** (the default, and what every pre-existing STAFF user effectively has — don't silently narrow anyone's access on migration)
- Team management itself stays hardcoded ADMIN-only (`requireRole("ADMIN")`, never `requirePermission`) — no permission configuration path should ever let a STAFF member manage other staff
- Permissions embedded in the access-token JWT at login (same staleness model as `role` already has — takes effect next login/refresh, not instantly mid-session)
- `requirePermission("PRODUCTS")` middleware applied per admin route group
- Promoting STAFF → ADMIN clears any permissions restriction (it would otherwise sit there unused until a confusing future demotion silently reactivated it)
- Frontend: sidebar hides links a STAFF user can't access; a `<RequirePermission>` route guard shows a clear "access restricted" message on direct/bookmarked URL access rather than a broken page; Team management UI has permission checkboxes per staff member (leave all unchecked = full access)

## 7. The "opt-in integration" pattern — apply consistently
Every third-party integration in this app (Razorpay, Twilio, Cloudinary, Sentry, Google Sign-In) follows the same shape:
- A single env var (or small group) that's empty/unset by default
- An `xEnabled = Boolean(process.env.X_KEY)` check
- When disabled: either a harmless no-op, a dev-friendly console-log fallback (mailer, SMS), or a local-disk fallback (image upload) — **never a crash**
- When enabled: the real integration, with zero code changes needed elsewhere

Keep this pattern for anything new. It's what makes the app runnable locally with zero paid accounts while staying production-ready.

## 8. Known environment gotcha (informational — probably doesn't apply to Antigravity)
The original build was done in a sandboxed environment that blocked `prisma generate` from reaching `binaries.prisma.sh`, so runtime testing had to be verified by typecheck + build + reasoning rather than actually running the server end-to-end in that sandbox. If Antigravity's environment has normal internet access, this won't be an issue — just run `npx prisma generate && npx prisma migrate dev && npm run prisma:seed` normally and everything should boot.

## 9. What's honestly still not done (don't assume it exists)
- Frontend half of multi-tenancy (store switcher, subdomain/path routing, per-store branding) — Phase 7 only did the backend
- Product variants (a product is a single SKU; no "500g/1kg/5kg" grouping)
- Deeper LTV/segmentation analytics beyond new-vs-returning and cohort retention
- Any subscription/recurring billing for the *platform itself* (the recurring-orders feature is a customer-facing grocery subscription, not SaaS billing for store owners)

## 10. Instruction to the agent
Please scaffold this project from scratch following the structure and phases above, implementing Phase 1 fully and completely first (with a working seed script and a real, runnable dev environment), verify it builds and typechecks, then proceed through Phases 2–12 in order, verifying after each phase. Ask me before making any architectural deviation from what's documented above — everything here reflects a decision already made, not a suggestion.
