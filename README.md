# EventHub: Event Ticket Booking Platform

![CI](https://github.com/MUSKAN4946/event-booking-platform/actions/workflows/ci.yml/badge.svg)

A full-stack MERN app where users browse events, pick seats on a live seat map, book tickets and get a QR ticket by email. Admins manage events and track bookings.

**Live demo:** https://event-booking-platform-rosy.vercel.app

> The backend runs on a free tier, so the first request can take 30 to 60 seconds to wake up.

**Try it:** click **Sign up** and create an account. You can use a fake email like `test@example.com`. No verification is needed.

## Screenshots

| Home | Seat selection |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Seats](docs/screenshots/seats.png) |

| Ticket | Admin dashboard |
|---|---|
| ![Ticket](docs/screenshots/ticket.png) | ![Admin](docs/screenshots/admin.png) |

| Reviews | Mobile view |
|---|---|
| ![Reviews](docs/screenshots/reviews.png) | ![Mobile view](docs/screenshots/mobile.png) |

## Features

**Booking**
- Event search, category filter and pagination
- Real-time seat locking with Socket.io: a seat you pick is held for 5 minutes and shown as held to other users
- Double booking is prevented at the database level with a partial unique index on event and seat
- Booking cancellation releases the seats and updates every open seat map live
- Payment flow with Razorpay (test mode) and a demo mode, with server-side signature verification
- QR code ticket and an email confirmation

**Accounts and security**
- JWT authentication with bcrypt password hashing and role-based access (user and admin)
- Change password and forgot password (hashed, single-use, expiring reset token)
- Helmet security headers, rate limiting, CORS allow-list and input validation

**Admin**
- Dashboard with revenue and bookings stats (MongoDB aggregation)
- Create, edit and delete events, with photo upload to Cloudinary

**Community**
- Reviews and ratings, limited to people with a confirmed booking (one review per user per event)

**Quality**
- Automated API tests with Vitest and Supertest, run on every push by GitHub Actions
- Installable PWA, responsive on mobile and desktop

## Tech stack

**Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Socket.io client
**Backend:** Node.js, Express, MongoDB with Mongoose, Socket.io, JWT, bcrypt, Razorpay, Cloudinary, Brevo (email API)
**Testing and CI:** Vitest, Supertest, mongodb-memory-server, GitHub Actions
**Deployment:** Vercel (frontend), Render (backend), MongoDB Atlas (database)

## Run locally

```bash
# backend
cd backend
npm install
cp .env.example .env   # fill in your values
npm run dev

# frontend
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Run the tests

```bash
cd backend
npm test
```

Tests run against a temporary in-memory MongoDB, so no real data is touched.

## Environment variables

Backend: `PORT`, `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL`, `PAYMENT_MODE`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `BREVO_API_KEY`, `EMAIL_FROM`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

Frontend: `VITE_API_URL`, `VITE_SOCKET_URL`

## Notes

- Payments are not real. The app uses Razorpay test mode or a built-in demo mode.
- Cancelling a booking does not trigger a refund in this demo.
- UI mockups were created with AI assistance and implemented in React by me.
- Event data is fictional.