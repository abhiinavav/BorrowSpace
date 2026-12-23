# BorrowSpace

Borrow More. Buy Less. Build Community.

## Status

Backend: 29 automated tests pass (local MongoDB replica set).
Browser (headless Chromium, independent sessions, `e2e/`): lifecycle 19/19, admin 13/13, messaging 15/15, friends 16/16, global search 11/11, suspension 10/10, branding and theme 8/8.

Browser-tested: everything in earlier releases, plus: suspending a user with two live sessions (both sockets disconnected at once, sending refused, existing access token rejected, second session ended, no sign-in, no silent reconnect, works again after restore); BorrowSpace name, logo and favicon; persistent light and dark themes; reduced-motion rendering; global search arrow keys, Enter and Escape.
API-tested only: search rate limit, exclusions and privacy, friend rules, upload validation, audit log, removed listings cancelling pending requests.
Implemented, only checked by the pages still working: Framer Motion page transitions (no test asserts the animation itself). Light-theme contrast was checked by computed colours on a few pages, not reviewed visually on every screen.

Unverified (needs your credentials): live Cloudinary uploads; MongoDB Atlas.
Not built: communities; nearby search with MongoDB geospatial queries and the Leaflet map; image upload and preview screens; profile-picture uploads (avatars show initials).
Known limit: an open socket keeps the token it connected with until it reconnects (suspension still disconnects it immediately).

## Image uploads

Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET in backend/.env (never in the frontend). POST /api/uploads with multipart field "image" (JPEG, PNG or WebP, up to 5 MB) returns {url}. Send up to 5 such URLs as "images" when creating or editing a listing.

## Meetups

PUT /api/requests/:id/meetup {place, address?, lat?, lng?, at} proposes or changes; POST /api/requests/:id/meetup/confirm {version} agrees; GET /api/requests/:id returns the exchange. The time must be in the future and on a booked UTC day.

## Run

    cd backend && npm install && cp .env.example .env   # fill in values
    npm run dev
    npm test   # use a separate test database

## API

Every non-GET request needs the header `X-Requested-With: borrowspace`.
Protected routes need `Authorization: Bearer <accessToken>`.

- POST /api/auth/register | login | refresh | logout, GET /api/auth/me
- GET, POST /api/listings; GET, PATCH /api/listings/:id; GET /api/listings/:id/availability
- GET /api/users/:id, PATCH /api/users/me, GET /api/users/search?q=&page=&limit= (rate limited, 60/min per user)
- GET /api/friends, GET /api/friends/requests, POST | DELETE /api/friends/:userId, PATCH /api/friends/:id/accept | decline | cancel (socket event friends:changed)
- GET /api/notifications, PATCH /api/notifications/:id/read | read-all
- GET /api/wishlist, POST | DELETE /api/wishlist/:listingId
- GET /api/messages, GET | POST /api/messages/:userId. Socket.io: connect with auth {token}; events notification, message, typing
- POST /api/requests; GET /api/requests/sent | received
- PATCH /api/requests/:id/approve | reject | cancel | handover | return-request | confirm-return

Booking dates are inclusive UTC days. Either side can cancel an approved booking until handover. Handover is only possible during the booked dates and after any earlier borrower has returned the item. On return, later days are released; today stays booked.
GET /api/listings/mine lists your own listings.

## Known gaps

No password reset, account suspension, email verification or overdue handling. Sign-up reveals whether an email is registered. Access tokens stay valid for up to 15 minutes after logout. Rate limits are per server instance.
