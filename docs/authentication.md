# Authentication integration

Authentication is owned by the separate RangerWise API. The frontend uses
`POST /auth/sign-up`, `POST /auth/sign-in`, and `GET /auth/me` from the API
documented at `http://localhost:3010/docs#/`.

The auth server action stores the API access token in an HttpOnly, SameSite=Lax
cookie. Server-side API requests send it as a bearer token. Sign-out clears the
frontend cookie; the API currently has no sign-out endpoint. The token lifetime
and refresh behavior are controlled by the backend and should be confirmed
against its implementation.

Set `RANGERWISE_API_URL` to the backend origin. The local default is
`http://localhost:3010`. Keep secrets and access tokens out of client-side
storage and never log credentials or tokens.

The API currently has no endpoints for invitations, user profile names, or
display-language preferences. Their frontend controls remain visible but
disabled until the API supports them.