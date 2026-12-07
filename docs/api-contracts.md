# API Contracts — Breww Clone

## Base URL
- Production: `http://localhost:3001/api/v1`
- Development: `http://localhost:3001/api/v1`

## Authentication
All API endpoints require JWT Bearer token in Authorization header:
```
Authorization: Bearer <accessToken>
```
Tokens obtained via `POST /api/v1/auth/login`
Tokens refreshed via `POST /api/v1/auth/refresh`

## Multi-tenancy
All endpoints automatically filter by `tenant_id` via interceptor.
Tenant context injected through `@Tenant()` decorator.
Row Level Security (RLS) enforced at database level.

## Error Format
```json
{
  "statusCode": number,
  "message": string,
  "error": string
}
```

## Common Headers
- `Content-Type: application/json`
- `Authorization: Bearer <token>`
- `Accept: application/json`