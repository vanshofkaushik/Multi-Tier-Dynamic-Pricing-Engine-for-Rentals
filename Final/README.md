# DynamicRent

DynamicRent is a rental-property platform with one React frontend and an Express/MongoDB backend.

## Project structure

- `frontend-react/` — the only frontend application (React + Vite).
- `backend/` — Express API, MongoDB models, controllers, routes, and pricing service.
- `backend/.env.example` — safe environment-variable template.

Legacy HTML pages, vanilla JavaScript frontend modules, CSS files, static demo pages, and old static-server test harnesses have been removed. The React application owns the UI and its global styles through `src/GlobalStyles.jsx`.

## Requirements

- Node.js 20+
- MongoDB Atlas or a local MongoDB instance.

## Configure the backend

From the project root:

```bash
cd backend
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env` and set:
- `MONGODB_URI` — your own MongoDB connection string.
- `JWT_SECRET` — a unique random secret of at least 32 characters.
- `PORT=5000` (optional; defaults to 5000).

Do not commit or share `backend/.env`.

## Run the backend

```bash
cd backend
npm install
npm run dev
```

The API health endpoint is `http://localhost:5000/api/health`.

## Run the React frontend

Open a second terminal:

```bash
cd frontend-react
npm install
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`).

The React app calls `http://localhost:5000/api` by default. To change it, copy `frontend-react/.env.example` to `frontend-react/.env` and update `VITE_API_URL`.

## React routes

- `/` — landing page
- `/properties` — searchable/filterable marketplace
- `/property/:id` — property details, quote preview, booking request
- `/login`, `/register` — API-backed authentication
- `/customer`, `/customer/bookings` — customer dashboard and reservations
- `/owner` — owner overview
- `/owner/properties` — create, edit, and delete listings
- `/owner/bookings` — confirm/reject guest requests
- `/owner/pricing` — dynamic quote, approval, and price history
- `/owner/analytics` — portfolio and booking metrics

## Backend integration and access controls

- Authentication uses JWT Bearer tokens.
- Property creation, update, and deletion require an authenticated owner.
- Booking creation requires an authenticated customer.
- Booking list/detail reads require authentication and are scoped to the signed-in customer or owner's properties.
- Booking status changes require an authenticated owner.
- Pricing approval and pricing-history access require the owning authenticated owner.
- Booking totals are calculated by the backend using the current approved property rate.

## Important credential note

The source archive supplied for migration contained a MongoDB connection string in its environment files. Those live credentials have been removed from this cleaned project. If that connection string was active or has been shared elsewhere, rotate the MongoDB database password in Atlas and update your private `backend/.env` with the new connection string.

## Demo accounts

Demo users are seeded by the backend when MongoDB connects. The original seed credentials may be used only if the seed process completed and those accounts still exist in your database. For real deployments, replace demo credentials and configure a strong JWT secret.
