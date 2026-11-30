# Patient-Management-System-

Comprehensive Multi-Speciality Patient Management System (PMS) featuring:
- Role-based 3-Portal Architecture (Patient, Doctor, Admin)
- Doctor Username & Password Management with Admin Access Control
- User Role Management (Switch roles between Doctor and Admin with confirmation)
- OPD Consultation, Appointments, Clinical Records & Prescription Management
- Dual Payment Integrations: Instant UPI QR Code (`mukeshmukesh1750@okhdfcbank`) and Razorpay
- 1-Click Instant Reports Export (Excel .csv and Hospital-Branded PDF)
- Modern Responsive Healthcare UI/UX

## Project structure
- `frontend/` React application (Vite, React Router, Redux Toolkit)
- `backend/` Express REST API, JWT authentication, Supabase access, Razorpay order creation and signature verification
- `supabase/schema.sql` database schema, indexes, constraints and RLS policies

## Requirements
- Node.js 20+
- Supabase project
- Razorpay test account (optional until testing payments)

## 1. Configure Supabase
1. Create a Supabase project.
2. Open SQL Editor and run `supabase/schema.sql`.
3. Copy the project URL and **service role key** from Project Settings → API. The service role key is backend-only and must never be placed in the frontend.

## 2. Configure backend
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```
Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`. For Razorpay, set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET`. The API runs at `http://localhost:5000`.

Create an initial user using `POST /api/auth/register` with `{ "name":"Admin", "email":"admin@example.com", "password":"ChangeMe123!" }`. Registration is open in this assignment starter; disable or protect it before production deployment.

## 3. Configure frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Set `VITE_API_URL=http://localhost:5000/api` and `VITE_RAZORPAY_KEY_ID` to the Razorpay **key ID** only. The secret key stays on the server.

## Main API endpoints
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET|POST /patients`, `GET|PUT|DELETE /patients/:id`
- `GET|POST /bills`, `GET|PUT|DELETE /bills/:id`
- `POST /payments/order`, `POST /payments/verify`, `GET /payments/bill/:billId`
- `GET /dashboard/summary`

All routes except register/login require `Authorization: Bearer <JWT>`.

## Payment flow
1. Frontend requests an order for a pending bill.
2. Backend reads the bill from Supabase and creates a Razorpay order using the server secret.
3. Checkout returns payment ID, order ID and signature.
4. Backend verifies HMAC-SHA256 signature using `RAZORPAY_KEY_SECRET`, then records payment and marks the bill paid.
5. For production, add Razorpay webhooks and reconcile webhook events idempotently. Never trust client-supplied amount or payment status.

## Notes / production hardening
- This is an assignment-ready starter, not a certified medical-record system. Use synthetic data only until security, privacy, audit, backup and compliance requirements are reviewed.
- Restrict registration, add rate limiting, email verification, password reset, audit logs, pagination and automated tests before production.
- Keep `.env` files out of version control. Supabase service role key and Razorpay secret must never be shipped to the browser.
- The backend uses a service-role Supabase client and enforces ownership by the authenticated user in application queries. Review RLS policies and deploy least-privilege access controls for your environment.
