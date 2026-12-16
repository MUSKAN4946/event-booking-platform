# EventHub: Event Ticket Booking Platform

![CI](https://github.com/MUSKAN4946/event-booking-platform/actions/workflows/ci.yml/badge.svg)

A full-stack MERN app where users browse events, pick seats on a live seat map and book tickets with a QR code. Admins manage events and track bookings.

**Live demo:** https://event-booking-platform-rosy.vercel.app

> The backend runs on a free tier, so the first request can take 30 to 60 seconds to wake up.

**Try it:** click **Sign up** and create an account with any email. No verification needed.

## Screenshots

| Home | Seat selection |
|---|---|
| ![Home](docs/screenshots/home.png) | ![Seats](docs/screenshots/seats.png) |

| Ticket | Admin dashboard |
|---|---|
| ![Ticket](docs/screenshots/ticket.png) | ![Admin](docs/screenshots/admin.png) |

![Mobile view](docs/screenshots/mobile.png)

## Features

- JWT authentication with bcrypt password hashing and role-based access (user and admin)
- Event search, category filter and pagination
- Real-time seat locking with Socket.io: a seat you pick is held for 5 minutes and shown as held to other users
- Double booking is prevented at the database level with a unique index on event and seat
- Payment flow with Razorpay (test mode) and a demo mode, with server-side signature verification
- QR code ticket
- Admin dashboard: revenue and bookings stats (MongoDB aggregation), event create, edit and delete
- Installable PWA, responsive on mobile and desktop

## Tech stack

**Frontend:** React, Vite, Tailwind CSS, React Router, Axios, Socket.io client
**Backend:** Node.js, Express, MongoDB with Mongoose, Socket.io, JWT, bcrypt, Razorpay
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

## Notes

- Payments are not real. The app uses Razorpay test mode or a built-in demo mode.
- UI mockups were created with AI assistance and implemented in React by me.
- Event data is fictional.