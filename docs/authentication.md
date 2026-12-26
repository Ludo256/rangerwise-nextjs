# Authentication integration

Authentication is owned by the separate RangerWise API. The frontend uses
`POST /v1/auth/sign-up`, `POST /v1/auth/token`, and `GET /v1/me` from the API
documented at `http://localhost:3010/docs#/`.

Registration requires a `displayName` (1–100 characters), email, and password.
The frontend trims the display name and email before sending them.

The auth server action stores the API tokens in HttpOnly, SameSite=Lax
cookies. Server-side API requests send the access token as a bearer token,
and its cookie expires according to the API's `expiresIn` value. Sign-out
uses the refresh token to revoke the device session via `POST /v1/auth/sign-out`,
then clears both cookies. The frontend doesn't automatically refresh the
access token; sign in again after it expires.

Set `RANGERWISE_API_URL` to the backend origin. The local default is
`http://localhost:3010`. Keep secrets and access tokens out of client-side
storage and never log credentials or tokens.

The `/invite` page lists pending invitations from `GET /v1/me/invitations`.
A shared `/invite?id=…` link opens an invitation without accepting it and is
preserved through sign-in or registration. The API matches the invitation to
the signed-in user's verified email address. Accepting or declining calls
`POST /v1/me/invitations/{id}/decision`; only acceptance grants membership.

The API currently has no endpoints for updating user profile names or
display-language preferences. Those frontend controls remain disabled.