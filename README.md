# 🚀 PlayLance — Freelance Auction & Bidding Marketplace

**PlayLance** is a full-stack **MERN** (MongoDB, Express, React, Node.js) freelance auction and bidding platform where clients launch project auctions and freelancers compete with live or sealed bids, backed by built-in escrow protection.

---

## ✨ Key Features

- **🔨 Multiple Auction Types**:
  - **Reverse Auction**: Open competitive bidding where freelancers lower their bids to win.
  - **Sealed Bid**: Competitor bid amounts remain private until the client awards the contract.
  - **Fixed Price**: Standard freelance project listing with proposals.
- **⏱️ Live Bid Room & Leaderboard**:
  - Real-time ticking auction countdown timers (`Ending Soon` alerts & anti-sniping extensions).
  - Freelancers can **revise / lower** existing bids with full bid history tracking and one-click undercut helpers.
  - Automatic **Outbid** and **Auction Awarded** notifications.
- **🛡️ Local Escrow & Payments**:
  - Built-in **Local Escrow** mode (`PAYMENT_MODE=local`) for instant local testing without Stripe keys: *Award Bid → Fund Escrow (`$winningBid`) → Complete Work → Release Escrow*.
  - Optional Stripe Checkout integration when `STRIPE_SECRET_KEY` is configured.
- **💬 Messaging, Reviews & Dashboards**:
  - Direct client–freelancer messaging linked from bid cards and project rooms.
  - 5-star project reviews, role-based dashboards, and dark/light theme toggle.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS, React Router v6, Axios, Lucide React, React Hot Toast
- **Backend**: Node.js, Express.js, Mongoose (MongoDB Atlas or local MongoDB / Docker), JWT, BcryptJS

---

## ⚙️ How to Run Locally

### Prerequisites
- **Node.js** v18+ and **npm** v9+
- **MongoDB** (MongoDB Atlas URI, local MongoDB, or Docker via `docker compose up -d`)

### 1. Install Dependencies
From the project root (`PlayLance/`):
```bash
npm run install:all
```

### 2. Configure Environment Variables

Create `server/.env`:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_or_local_uri
JWT_SECRET=playlance_local_dev_secret_key_2026
CLIENT_URL=http://localhost:5173
PAYMENT_MODE=local
NODE_ENV=development
```

Create `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Seed Demo Data (Users & Live Auctions)
```bash
npm run seed
```

### 4. Start Both Servers
```bash
npm run dev
```
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000/api

---

## 👤 Demo Accounts

All seeded demo accounts use the password: **`password123`**

| Role | Name | Email | What You Can Test |
| :--- | :--- | :--- | :--- |
| **Client** | Alex Morgan | `client@playlance.dev` | Launch auctions, review bids, award contracts, fund & release escrow |
| **Client** | Priya Nair | `priya@playlance.dev` | Manage sealed-bid & fixed-price listings |
| **Freelancer** | Liam Chen | `freelancer1@playlance.dev` | Place bids, lower/revise bids, compete on leaderboards |
| **Freelancer** | Sofia Rodriguez | `freelancer2@playlance.dev` | Compete in UI/UX & React auctions |
| **Freelancer** | Marcus Vance | `freelancer3@playlance.dev` | Bid on AI & DevOps projects |

---

## 🔌 Main API Endpoints

| Endpoint Prefix | Purpose |
| :--- | :--- |
| `/api/auth` | Register, login, current user, password reset |
| `/api/projects` | Create, filter, sort, update, complete, and view auction projects |
| `/api/projects/:projectId/bids` | Public/sealed-safe live bid leaderboard |
| `/api/applications` | Place bids, revise bids (`PUT /:id/bid`), award/reject (`PUT /:id/status`) |
| `/api/payments` | Local escrow & Stripe checkout (`POST /create-checkout-session`), release (`PUT /:id/release`) |
| `/api/messages` | Conversations and messages |
| `/api/reviews` | Project ratings and feedback |
| `/api/notifications` | Auction, outbid, and escrow alerts |
| `/api/dashboard` | Role-specific metrics |

---

## 📜 Useful Scripts (Root)

- `npm run dev` — Run backend (`5000`) and frontend (`5173`) concurrently
- `npm run seed` — Reset & seed demo users and live auctions
- `npm run install:all` — Install dependencies in `server/` and `client/`
