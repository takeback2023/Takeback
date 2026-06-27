# Takeback — Full Stack Application

## 🚀 Quick Start

### 1. Start MongoDB
```bash
brew services start mongodb-community
```

### 2. Start Backend (Port 5001)
```bash
cd backend
npm run dev
```

### 3. Seed Test Data (first time only)
```bash
cd backend
npm run seed
```

### 4. Start Frontend (Port 5173)
```bash
cd ../Takeback-Ui-demo    # or the frontend directory
npm run dev
```

Open → **http://localhost:5173**

---

## 🔐 Test Credentials

| Role  | Email | Password |
|-------|-------|----------|
| **Admin** | `admin@takeback.com` | `admin123` |
| **User**  | `user@takeback.com`  | `user123`  |

---

## 🥤 Test Cups (Pre-seeded)

| Cup ID | Direct URL |
|--------|-----------|
| CUP-001 | http://localhost:5173/cup/CUP-001 |
| CUP-002 | http://localhost:5173/cup/CUP-002 |
| CUP-003 | http://localhost:5173/cup/CUP-003 |
| CUP-004 | http://localhost:5173/cup/CUP-004 |
| CUP-005 | http://localhost:5173/cup/CUP-005 |

---

## 🧪 End-to-End Test Flows

### Flow 1 — Admin Portal
1. Open **http://localhost:5173**
2. Click **Login** → use `admin@takeback.com / admin123`
3. Navigate to **http://localhost:5173/admin**
4. You'll see the admin dashboard with 7 tabs:
   - **Analytics** — platform stats (cups, users, rentals, refunds)
   - **Cup Registry** — register/remove cups + download QR codes
   - **Approvals** — verify or reject return requests
   - **Borrow Logs** — full borrow history with filter
   - **Users** — all registered users with balances
   - **Partners** — café partnership applications + status updates
   - **Wallet Adj** — manually credit/debit any user's wallet

### Flow 2 — User Borrow & Return
1. Login as `user@takeback.com / user123`
2. Navigate to **http://localhost:5173/cup/CUP-001**
3. Click **Borrow This Cup** — ₹150 is deducted from wallet
4. Go to **/account** → Borrow Log shows "In Escrow"
5. Navigate back to **/cup/CUP-001** → click **Request Return**
6. Switch to admin → **Approvals** tab → click **✓ Approve**
7. User wallet gets ₹50 refunded

### Flow 3 — Partner Application
1. Navigate to **/for-cafes**
2. Fill in the partnership intake form and submit
3. Login as admin → go to **/admin** → **Partners** tab
4. Update the application status: pending → contacted → onboarded

### Flow 4 — Account Wallet
1. Login as a user
2. Navigate to **/account**
3. Switch between **Borrow Log** and **Wallet Ledger** tabs to see history

---

## 🏗️ Architecture

```
Takeback-Ui-demo/          ← React/Vite Frontend (port 5173)
├── src/components/
│   ├── AdminDashboard.jsx  ← 7-tab admin control panel
│   ├── AccountWallet.jsx   ← User wallet + borrow history + ledger
│   ├── LoginModal.jsx      ← Auth modal (login + register)
│   ├── CupDetails.jsx      ← Borrow/return individual cup page
│   ├── B2BPortal.jsx       ← Café partnership form
│   └── ...

takeback/backend/          ← Express/MongoDB Backend (port 5001)
├── src/
│   ├── controllers/
│   │   ├── adminController.js    ← 9 admin operations
│   │   ├── authController.js     ← register, login, /me
│   │   ├── borrowController.js   ← borrow, return-request
│   │   ├── cupController.js      ← CRUD + QR generation
│   │   ├── userController.js     ← dashboard + wallet txns
│   │   └── partnerController.js  ← café form submission
│   ├── models/
│   │   ├── User.js, Cup.js, BorrowRecord.js
│   │   ├── WalletTransaction.js, PartnerApplication.js
│   └── routes/
│       ├── adminRoutes.js    ← 9 protected admin routes
│       ├── authRoutes.js, cupRoutes.js
│       ├── borrowRoutes.js, userRoutes.js, partnerRoutes.js
├── scripts/
│   └── seedTestData.js    ← Creates test data (npm run seed)
```

## 🔌 API Reference

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | Public | Create account |
| POST | `/api/auth/login` | Public | Get JWT token |
| GET | `/api/auth/me` | User | Get current user |
| GET | `/api/cups` | Public | List all cups |
| GET | `/api/cups/:id` | Public | Cup detail + borrow record |
| POST | `/api/cups` | Admin | Register cup (generates QR) |
| DELETE | `/api/cups/:id` | Admin | Remove cup |
| POST | `/api/borrow` | User | Borrow cup (−₹150) |
| POST | `/api/return-request` | User | Submit return |
| GET | `/api/user/dashboard` | User | Wallet + history |
| POST | `/api/partners` | Public | Submit café application |
| GET | `/api/admin/analytics` | Admin | Platform stats |
| GET | `/api/admin/users` | Admin | All users |
| GET | `/api/admin/pending-returns` | Admin | Pending verifications |
| POST | `/api/admin/verify-return` | Admin | Approve return (+₹50 refund) |
| POST | `/api/admin/reject-return` | Admin | Reject return |
| POST | `/api/admin/adjust-cashback` | Admin | Manual wallet adjustment |
| GET | `/api/admin/borrow-records` | Admin | Full borrow log |
| GET | `/api/admin/partner-applications` | Admin | All café applications |
| PATCH | `/api/admin/partner-applications/:id` | Admin | Update app status |
