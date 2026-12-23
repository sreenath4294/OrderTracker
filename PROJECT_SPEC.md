# Build: Frozen Food Order Management - Test App (PWA)

## Change log
- 2026-12-22:
  - Settings list items get a permanent id: `{ id, label, active }`. Records store the item id, and every screen shows the item's current label, so renaming an item updates the name shown on all existing records. Payments are never rewritten.
  - Product, vehicle and route names must be unique. A vehicle registration number, when entered, must be unique.
  - An admin cannot change their own role or deactivate themselves, so the app always keeps at least one active admin.
  - Order rounding: line weights and line totals keep full precision; only the order total is rounded, to the paisa (half up).
  - Orders can be edited at any status except Cancelled.
  - Creating an order needs a connection (the order number comes from a server counter). Editing an order works offline.
  - Order list shows all orders, latest delivery date first (newest order first within a date).
  - An order can be cancelled at any status, even after delivery. The reason is stored on the order (cancelReason) and in the activity log.
  - The same vehicle can be used on more than one run on the same day.
  - While a run is Planned, its route, date and vehicle can all be changed. Creating or changing a run needs a connection. Runs cannot be deleted.
  - Run uniqueness (route + date) is enforced with a key document per route and date (routeRunKeys).
  - Editing an order that is on a run shows the payload warning if the edit takes the run over its payload.
  - Not handled for now: changing the delivery date of an order that is on a run, or changing a run's date when it has orders. The order and run dates can then differ.
- 2026-12-23 (step 7, payments):
  - Payments can be recorded on Credit and Paid orders, in full or in part. Payments are create-only.
  - An order saved with mode Paid records its uncovered balance as an automatic payment (automatic: true), in the same transaction. Paid mode is identified by the settings item id pm_paid.
  - Overpayment is allowed. The excess is shown as credit owed to the customer (order and customer account).
  - Cancelled orders cannot take payments. Payments already on a cancelled order are shown separately on the customer account and are not billed.
  - Customer account: billed (excluding cancelled), paid, outstanding, credit, plus the customer's orders and payments.
- 2026-12-23 (step 8, delivery):
  - Dispatch: only a Planned run with at least one Assigned order. Every Assigned order on the run moves to Out for Delivery (logged on each order), and the run becomes Dispatched. Cancelled orders are skipped. Dispatch runs in one transaction and needs a connection.
  - After dispatch the run cannot be changed, and orders cannot be added or removed.
  - Mark delivered: an order that is Out for Delivery becomes Delivered (logged). Available from the run page and the order page. Works offline.
  - Complete: only a Dispatched run. If orders are still out for delivery, the user is warned and may still complete.
- 2026-12-23 (staff creation):
  - Admins create staff logins from Staff > Add (no Firebase console step). Email must be unique among staff. A temporary password is set by the admin.
- 2026-12-23 (review changes, batch A2):
  - Products: bags have a weight type. Fixed-weight bags work like boxes: fixed weight, priced per bag. Weighed (varies) bags are priced per kg.
  - Price changes: a product's price history is kept as {price, effectiveFrom}. Changing a price asks for the date it applies from (today or later). Orders take their price when created, so orders created on or after that date use the new price, and earlier orders keep theirs. Editing an existing order does not re-price its lines.
  - Side menu: the pin icon sits at the top right of the side menu. Tapping it unpins the menu; the pin icon in the slide-out menu keeps it open on tablets and computers.
- 2026-12-23 (review changes, batch A):
  - Header shows the app name on the right; tapping it opens the home page.
  - Side menu: on tablets and computers it can be kept open permanently (remembered per device). Phones keep the slide-out menu.
  - Office and admin can change an order's status manually, with a reason, to any status except Cancelled. Every change is logged.
  - Payments page shows orders in three sections by payment status: Paid, Partly paid, Unpaid. Cancelled orders are left out.
  - Route runs have a driver (an active staff member), required on save and before dispatch. The driver is shown on the run and in the run list.
  - Pending (batch B): variable-weight bags with weighing at loading, fixed-weight bags priced per bag, and the Loaded status.
- 2026-12-23 (dashboard):
  - Home screen shows today's orders (total excludes cancelled; the status breakdown includes cancelled), today's route runs with their load, and the number of orders due tomorrow. Each count links to the filtered Orders list or Route runs list.
- 2026-12-21:
  - Roles reduced to admin and office. The delivery role and delivery view move to a later version.
  - Payment modes seeded as Paid and Credit only. "Credit" means cash was not received on the order.
  - Payment voiding removed for now.
  - Stop sequencing in route runs removed for now.
  - Dispatching a run moves its orders to Out for Delivery. There is no separate per-order "out for delivery" action.
  - Language set to JavaScript. Currency set to Indian Rupee (₹).

## Context
I run a frozen food distribution business. My office has fewer than 10 staff, each with an Android or iPhone. We need a Progressive Web App (PWA) that staff use from their phone browser (added to the home screen) to manage products, customers, vehicles, routes, staff logins, and orders, with all data shared live across users. Payments are tracked only as amounts received from customers. This is a TEST version that will later become the full production app, so write clean, modular code and keep data logic separate from UI.

## Tech stack
- React (Vite) with JavaScript
- Tailwind CSS, mobile-first, large touch targets
- Firebase: Authentication (email/password), Cloud Firestore (real-time database), Firebase Hosting
- PWA: web manifest, service worker, installable on Android and iOS, offline caching of the app shell
- Firestore offline persistence enabled
- Project structure: src/components, src/pages, src/hooks, src/services (all Firebase calls), src/utils (calculations and formatting), firestore.rules, firebase.json

Do NOT build a separate Node backend. All data access goes through Firestore with Security Rules.

## User accounts and roles
- Login with email and password. Each staff member logs in with their own credentials.
- Two roles stored in a `users` collection: admin, office.
  - admin: everything, including staff, vehicles, settings, and all office functions
  - office: manage customers, products, orders, routes, route runs, and payments
- A delivery role (drivers viewing their own vehicle's runs) is planned for a later version and is out of scope for this test.
- Staff accounts are created by an admin inside the app: name, email, role and a temporary password (at least 8 characters). The app creates the Auth login on a separate, memory-only connection so the admin stays signed in, then writes the `users` document. The staff member changes their password with Forgot password. A marked placeholder shows where a Cloud Function (Blaze plan) can replace this later. The first admin is still created by hand (README).
- Every page requires login. Unauthorised routes redirect to login.
- A signed-in user with no `users` document, or with `active: false`, sees a clear message and is signed out.

## Settings (editable lists)
A `settings` collection holds the configurable lists, each as a document with an `items` array of `{ id, label, active }`:
- `customerTypes`: Retail, Wholesale, Hotel, Restaurant
- `billingTypes`: Cash, Credit, Monthly
- `paymentModes`: Paid, Credit
  - Paid: the customer pays for the order.
  - Credit: cash is not received on the order; the amount stays as balance due.
- `orderStatuses` are fixed in code, not editable (see Orders)

Seed these defaults on first run. Admin can add, rename, and deactivate items from a Settings page. Deactivated items no longer appear in dropdowns but remain on existing records. Nothing is hard-coded in the UI, so lists can be finalised later without code changes.

- Each item's `id` is permanent and never reused. Records (customers, orders, payments) store the item id, not the label.
- Screens always show the item's current label, so renaming an item changes the name shown on every existing record without rewriting any records.
- Labels must be unique within a list (ignoring case). Items cannot be deleted; deactivate them instead.
- When editing a record whose saved item has been deactivated, the dropdown still shows that item, marked "(inactive)", so saving does not change it.

## Data model

### products
- name (text, required, unique)
- packType: "bag" or "box" (required)
- fixedWeight (kg, number): required when packType is "box", not used for bags
- price (number, required): label it "Price per kg" for bags and "Price per box" for boxes
- active (boolean, default true)

Business rules:
- Box products always use their fixed weight. A box line's weight is locked to the product's fixedWeight.
- Bag products have no fixed weight. Weight is entered per order line.

### customers
- name (text, required)
- location (text, required)
- customerType (id of an item in settings.customerTypes, required)
- billingType (id of an item in settings.billingTypes, required)
- paymentType (id of an item in settings.paymentModes, required): the default payment mode, pre-filled on new orders
- phone (optional)
- active (boolean)

### vehicles
- name (text, required, unique, e.g. "Van 1")
- number (text, optional, registration number, unique when entered)
- payloadKg (number, required, maximum load capacity in kg)
- active (boolean)

### routes (master)
- name (text, required, unique, e.g. "Ameerpet route")
- notes (optional)
- active (boolean)

A route is a reusable area or delivery path. It does not hold a date or vehicle.

### routeRuns (a route assigned to a vehicle for one day)
- routeId (reference), routeName (denormalised)
- date (required)
- vehicleId (reference, required), vehicleName, payloadKg (denormalised)
- status: Planned, Dispatched, Completed
- createdBy, createdAt, updatedBy, updatedAt
- Unique per combination of routeId and date. Creating a second run for the same route and date should show an error. Enforced with a `routeRunKeys/{date}_{routeId}` document holding the run id, written in the same transaction.
- The same vehicle may be used on several runs on the same day.
- While Planned, the route, date and vehicle can be changed (needs a connection). Runs are not deleted.

Payload is checked at this level: the sum of totalWeight across non-cancelled orders in the run must not exceed the vehicle's payloadKg.

Orders on a run are listed by order number. Stop sequencing is out of scope for now.

### users (staff)
- name, email, phone, role (admin | office), active (boolean)
- Document ID equals the Firebase Auth UID.

### orders
- orderNumber (auto-generated, sequential, e.g. ORD-0001, created inside a Firestore transaction using a counter document at counters/orders)
- customerId (reference) and customerName (denormalised for display)
- deliveryDate (date, required, stored as "YYYY-MM-DD" text so it never shifts with time zones)
- items: array of line items (the same product may appear on more than one line), each with:
  - productId, productName, packType
  - quantity (integer, at least 1): number of boxes, or number of bags
  - weightPerUnit: for a box, filled from the product's fixedWeight and read-only; for a bag, entered by the user (required, greater than 0). Each bag in a bag line has this weight.
  - lineWeight = quantity × weightPerUnit
  - unitPrice: for a bag, the price per kg (copied from the product, editable by office/admin); for a box, the price per box (copied from the product, editable by office/admin)
  - lineTotal:
    - bag: lineWeight × unitPrice (weight × price per kg)
    - box: quantity × unitPrice (price per box)
- totalWeight = sum of lineWeight (calculated)
- totalAmount = sum of lineTotal + taxAmount, rounded to the paisa (calculated). Line totals are not rounded.
- paymentMode (id of an item in settings.paymentModes, required, pre-filled from the customer's paymentType)
- amountPaid (calculated from the payments collection, not typed directly)
- balanceDue = totalAmount - amountPaid (calculated)
- paymentStatus: Unpaid (amountPaid = 0), Partly Paid, Paid (balanceDue = 0)
- routeRunId (reference, optional until assigned)
- status: New, Assigned, Out for Delivery, Delivered, Cancelled
- An order can be edited at any status except Cancelled. Creating an order needs a connection; edits work offline.
- notes (optional)
- cancelReason (text, set when the order is cancelled)
- createdBy (UID and name), createdAt, updatedBy, updatedAt

Tax is out of scope for now. Leave a clearly named placeholder field (taxAmount = 0) so it can be added later without restructuring.

### payments
- orderId, customerId, customerName (denormalised)
- amount (number, greater than 0), mode (id of an item in settings.paymentModes), date, notes
- recordedBy (UID and name), createdAt
- Payments are never edited, deleted, or voided. A wrong payment is corrected by adding a note, so the history stays clean.
- Recording a payment updates the order's amountPaid and paymentStatus in the same Firestore transaction.

### activityLog (subcollection under each order)
- action (create, edit, status, assign, unassign, payment), oldValue, newValue, userId, userName, timestamp
- For edits, oldValue and newValue hold only the fields that changed.
- Write an entry on every create, edit, route assignment or unassignment, status change, and payment recorded.

## Screens and features

1. **Login:** email and password, clear error messages, "Forgot password" link (Firebase reset email).

2. **Dashboard:** counts of today's orders, orders by status, route runs today with load against payload, and orders due tomorrow. Tapping a count opens the filtered order list.

3. **Products:** searchable list with active/inactive filter. Add/edit form with name, packType toggle (Bag / Box), fixedWeight (shown and required only for Box), and price (label changes with packType). Deactivate instead of delete.

4. **Customers:** searchable list, filter by customerType. Add/edit form with all fields above. Deactivate instead of delete.

5. **Vehicles:** list plus add/edit form (name, number, payloadKg). Admin only.

6. **Routes:** list plus add/edit form (name, notes). Deactivate instead of delete. Office and admin can manage routes.

7. **Route runs (daily planning):**
   - Create a run by choosing a route, a date, and a vehicle. The vehicle dropdown shows its payloadKg.
   - Run detail shows the list of orders on it (by order number), total weight, payload, and a progress bar showing load as a percentage. Load turns amber at 90% and red above 100%.
   - Adding an order to a run that would exceed payload shows a clear warning and asks for confirmation. Do not block outright.
   - Orders can be added to or removed from a run before it is Dispatched. Each change is logged on the order. Only New orders for the run's date that are not on another run can be added; adding sets the order to Assigned, removing sets it back to New.
   - Editing an order already on a run shows the same payload warning if the edit takes the run over its payload.
   - Dispatching a run (office/admin) moves its orders to Out for Delivery. There is no separate per-order "out for delivery" action.
   - Each order is then marked Delivered individually (office/admin). Completing a run marks it Completed.

8. **Staff (admin only):** list of users with role and active status. Add/edit a staff document linked to an existing Auth account, set role (admin or office), and deactivate. An admin cannot change their own role or deactivate themselves.

9. **Settings (admin only):** edit customerTypes, billingTypes, paymentModes lists (add, rename, activate/deactivate).

10. **Orders:**
    - List with live updates (Firestore onSnapshot), showing all orders sorted by deliveryDate (latest first), then createdAt (newest first). Colour-coded status and payment badges.
    - Filters: date, status, customer, route run, paymentStatus.
    - Create/edit form:
      - Searchable customer picker. Choosing a customer pre-fills paymentMode from their paymentType.
      - Delivery date picker
      - Add multiple product lines with "Add product", remove line button
      - Box lines: weight locked to fixedWeight, quantity in boxes
      - Bag lines: quantity in bags, required weight per bag greater than 0
      - Live totals updated as the user types: total weight (kg) and total amount (currency)
      - paymentMode select, notes field
      - Save and Save & New buttons
      - Validation: at least one line, quantities and weights greater than zero, customer, date, and payment mode required
    - Order detail: all info, line items, payment summary (total, paid, balance), payments list, route run, activity log timeline, and action buttons for the next step (including "Mark delivered" once the order is Out for Delivery).
    - Assign to route run: choose a run for the order's delivery date, with the same payload check as in route runs. Unassigning is allowed before Out for Delivery.
    - Cancel an order with a reason, at any status (even after delivery). Cancelled orders stay in the history, cannot be edited, and are excluded from route payload totals. Payments already recorded are not changed.

11. **Payments:**
    - "Record payment" on an order detail page: amount (defaults to balance due), mode, date, notes. Amount cannot exceed balance due without a confirmation.
    - Payments list with filter by date, mode, and customer.
    - Customer detail page shows total billed, total paid, and outstanding balance across orders.

## Non-functional requirements
- Real-time: when one user creates or changes an order, payment, or route run, other logged-in users see it without refreshing.
- Mobile-first layout, works on Android Chrome and iPhone Safari, minimum 44px touch targets.
- Installable PWA: manifest with name, icons (192 and 512 px), theme colour, standalone display, and a service worker that caches the app shell.
- Clear message when offline and when changes are queued.
- Currency is Indian Rupee (₹), shown with two decimals and en-IN number formatting; weight shown in kg with two decimals.
- Numeric keyboard for quantity, weight, price, and amount fields.
- Use Firestore transactions for order number generation, payment recording (order balance update), and any multi-document writes.
- Calculations (line totals, order totals, balances, route loads) live in src/utils as pure functions with unit tests.
- Firestore Security Rules:
  - Only signed-in active users can read.
  - Admin only: write staff (users), vehicles, and settings.
  - Admin and office: write products, customers, routes, route runs, orders, and payments.
  - Payments are create-only (no update or delete).
  - No one can delete orders, payments, or activity logs (cancel only).

## Build approach
Work in this order and stop after each step so I can test before continuing:
1. Project setup, Firebase config (via environment variables), PWA manifest and service worker, login page, role-based routing
2. Settings (seeded lists), products, and customers (list, add, edit, deactivate)
3. Vehicles, routes, and staff management
4. Order create/edit with multi-product lines, box and bag rules, and live totals (with unit tests for the calculations)
5. Order list with live updates and filters, order detail with activity log
6. Route runs with payload check, and order assignment to runs
7. Payments and customer balances
8. Delivery status actions: dispatch run, mark orders delivered, complete run
9. Security rules, README with setup steps, and deployment to Firebase Hosting

Before writing code, list any assumptions you are making and ask me about anything unclear. Do not guess on pricing or business logic.

## Open questions (resolve before step 7)
- With payment modes Paid and Credit: should "Credit" be selectable when recording a payment, given that a recorded payment means money received?
- Does choosing "Paid" as an order's paymentMode do anything automatically (for example, record a payment for the full amount), or is it informational only, with paymentStatus always driven by recorded payments?

## Out of scope for this test
Tax calculation (placeholder only), invoices and receipts, delivery proof photos, WhatsApp/SMS notifications, inventory and cold-chain logs, accounting integration, discounts, delivery role and delivery view, payment voiding, stop sequencing in route runs.

## Acceptance criteria
- Two staff on different phones (one Android, one iPhone) log in, and an order created by one appears on the other within a couple of seconds.
- A box line always uses its fixed weight; a bag line requires a weight per bag.
- Bag total = weight × price per kg. Box total = boxes × price per box. An order with three lines shows correct total weight and amount.
- A route run for a vehicle shows a warning when the orders added would exceed the vehicle's payload.
- Dispatching a run moves all its non-cancelled orders to Out for Delivery.
- Recording a partial payment updates the balance and shows "Partly Paid"; full payment shows "Paid".
- Payment modes, customer types, and billing types can be added and deactivated in Settings and appear in dropdowns without a code change.
- An office user cannot open or edit Staff, Vehicles, or Settings.
- The app installs to the home screen on both Android and iPhone.
