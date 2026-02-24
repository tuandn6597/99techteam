# Score Board Module - API Specification

## Overview

This document specifies the backend API service for a real-time score board system that displays the top 10 user scores with live updates. The module handles score updates securely and broadcasts changes to connected clients.

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [API Endpoints](#api-endpoints)
3. [Data Models](#data-models)
4. [Authentication & Authorization](#authentication--authorization)
5. [Real-time Updates](#real-time-updates)
6. [Execution Flow Diagram](#execution-flow-diagram)
7. [Security Considerations](#security-considerations)
8. [Additional Improvements](#additional-improvements)

---

## Architecture Overview

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│                 │     │                 │     │                 │
│   Web Client    │◄────┤   API Server    │◄────┤    Database     │
│   (Browser)     │     │   (Node.js)     │     │  (PostgreSQL/   │
│                 │     │                 │     │   Redis)        │
└────────┬────────┘     └────────┬────────┘     └─────────────────┘
         │                       │
         │    WebSocket          │
         └───────────────────────┘
              (Live Updates)
```

### Components

1. **Web Client**: Browser-based frontend consuming the API and receiving live updates via WebSocket
2. **API Server**: Node.js/Express backend handling REST APIs and WebSocket connections
3. **Database**: PostgreSQL for persistent storage, Redis for caching and pub/sub
4. **Authentication Service**: JWT-based authentication with action tokens

---

## API Endpoints

### 1. Get Top Scores

Retrieves the current top 10 scores for the leaderboard.

```
GET /api/v1/scores/top
```

**Headers:**
```
Authorization: Bearer <jwt_token>  (optional - for personalized response)
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "scores": [
      {
        "rank": 1,
        "userId": "user_123",
        "username": "player1",
        "score": 15000,
        "updatedAt": "2024-01-15T10:30:00Z"
      },
      {
        "rank": 2,
        "userId": "user_456",
        "username": "player2",
        "score": 14500,
        "updatedAt": "2024-01-15T10:25:00Z"
      }
      // ... up to 10 entries
    ],
    "lastUpdated": "2024-01-15T10:30:00Z"
  }
}
```

---

### 2. Update User Score

Updates the user's score after completing an action. This endpoint is protected with action tokens to prevent unauthorized score manipulation.

```
POST /api/v1/scores/update
```

**Headers:**
```
Authorization: Bearer <jwt_token>
X-Action-Token: <action_token>
X-Request-Id: <unique_request_id>
```

**Request Body:**
```json
{
  "actionId": "action_abc123",
  "scoreIncrement": 100,
  "timestamp": "2024-01-15T10:30:00Z",
  "signature": "hmac_sha256_signature"
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "userId": "user_123",
    "previousScore": 14900,
    "newScore": 15000,
    "rank": 1,
    "inTopTen": true
  }
}
```

**Error Response (401 Unauthorized):**
```json
{
  "success": false,
  "error": {
    "code": "INVALID_ACTION_TOKEN",
    "message": "The action token is invalid or has expired"
  }
}
```

**Error Response (409 Conflict):**
```json
{
  "success": false,
  "error": {
    "code": "DUPLICATE_ACTION",
    "message": "This action has already been processed"
  }
}
```

---

### 3. Request Action Token

Before performing a scoreable action, the client must request a signed action token.

```
POST /api/v1/actions/token
```

**Headers:**
```
Authorization: Bearer <jwt_token>
```

**Request Body:**
```json
{
  "actionType": "complete_task",
  "metadata": {
    "taskId": "task_xyz"
  }
}
```

**Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "actionToken": "eyJhbGciOiJIUzI1NiIs...",
    "actionId": "action_abc123",
    "expiresAt": "2024-01-15T10:35:00Z",
    "maxScoreIncrement": 100
  }
}
```

---

## Data Models

### User Score

```typescript
interface UserScore {
  userId: string;
  username: string;
  score: number;
  createdAt: Date;
  updatedAt: Date;
}
```

### Action Token Payload

```typescript
interface ActionTokenPayload {
  actionId: string;        // Unique identifier for this action
  userId: string;          // User performing the action
  actionType: string;      // Type of action being performed
  maxIncrement: number;    // Maximum allowed score increment
  issuedAt: number;        // Unix timestamp
  expiresAt: number;       // Unix timestamp
  nonce: string;           // Random nonce for uniqueness
}
```

### Score Update Event

```typescript
interface ScoreUpdateEvent {
  type: 'SCORE_UPDATE';
  payload: {
    userId: string;
    username: string;
    newScore: number;
    rank: number;
    timestamp: string;
  };
}
```

---

## Authentication & Authorization

### JWT Authentication

All authenticated endpoints require a valid JWT token in the Authorization header.

```
Authorization: Bearer <jwt_token>
```

**JWT Payload:**
```json
{
  "sub": "user_123",
  "username": "player1",
  "iat": 1705312200,
  "exp": 1705398600
}
```

### Action Token System

To prevent unauthorized score increases, a two-phase commit approach is used:

1. **Phase 1 - Token Request**: Before starting an action, client requests an action token
2. **Phase 2 - Score Update**: After completing the action, client submits the token with the score update

The action token:
- Is cryptographically signed by the server
- Contains a unique action ID (prevents replay attacks)
- Has a short expiration time (5 minutes)
- Specifies the maximum allowed score increment
- Can only be used once (tracked in Redis)

---

## Real-time Updates

### WebSocket Connection

```
WSS /api/v1/ws/scoreboard
```

**Connection with Authentication:**
```javascript
const ws = new WebSocket('wss://api.example.com/api/v1/ws/scoreboard', {
  headers: {
    'Authorization': 'Bearer <jwt_token>'
  }
});
```

### Event Types

**Server → Client Events:**

1. **SCORE_UPDATE**: Broadcast when any user's score changes
```json
{
  "type": "SCORE_UPDATE",
  "payload": {
    "scores": [/* updated top 10 */],
    "changedUser": {
      "userId": "user_123",
      "previousRank": 2,
      "newRank": 1
    }
  }
}
```

2. **INITIAL_STATE**: Sent upon connection
```json
{
  "type": "INITIAL_STATE",
  "payload": {
    "scores": [/* current top 10 */]
  }
}
```

3. **HEARTBEAT**: Keep-alive ping
```json
{
  "type": "HEARTBEAT",
  "timestamp": "2024-01-15T10:30:00Z"
}
```

---

## Execution Flow Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         SCORE UPDATE FLOW                                     │
└──────────────────────────────────────────────────────────────────────────────┘

    ┌────────┐         ┌────────────┐         ┌─────────┐         ┌───────┐
    │ Client │         │ API Server │         │  Redis  │         │  DB   │
    └───┬────┘         └─────┬──────┘         └────┬────┘         └───┬───┘
        │                    │                     │                   │
        │  1. Request Action Token                 │                   │
        │  POST /api/v1/actions/token              │                   │
        │ ──────────────────►│                     │                   │
        │                    │                     │                   │
        │                    │  2. Generate unique │                   │
        │                    │     actionId + nonce│                   │
        │                    │                     │                   │
        │                    │  3. Store token     │                   │
        │                    │ ───────────────────►│                   │
        │                    │     (SET actionId,  │                   │
        │                    │      TTL: 5min)     │                   │
        │                    │                     │                   │
        │  4. Return signed  │                     │                   │
        │     action token   │                     │                   │
        │ ◄──────────────────│                     │                   │
        │                    │                     │                   │
        │  ═══════════════════════════════════════════════════════════ │
        │  ║         USER COMPLETES ACTION (e.g., task)              ║ │
        │  ═══════════════════════════════════════════════════════════ │
        │                    │                     │                   │
        │  5. Submit score   │                     │                   │
        │  POST /api/v1/scores/update              │                   │
        │  (with action token)                     │                   │
        │ ──────────────────►│                     │                   │
        │                    │                     │                   │
        │                    │  6. Verify token    │                   │
        │                    │     signature       │                   │
        │                    │                     │                   │
        │                    │  7. Check token     │                   │
        │                    │     not used        │                   │
        │                    │ ───────────────────►│                   │
        │                    │     (GET actionId)  │                   │
        │                    │ ◄───────────────────│                   │
        │                    │                     │                   │
        │                    │  8. Mark token used │                   │
        │                    │ ───────────────────►│                   │
        │                    │     (DEL actionId)  │                   │
        │                    │                     │                   │
        │                    │  9. Update score    │                   │
        │                    │ ────────────────────────────────────────►
        │                    │     (atomic increment)                  │
        │                    │ ◄────────────────────────────────────────
        │                    │                     │                   │
        │                    │  10. Update leaderboard cache           │
        │                    │ ───────────────────►│                   │
        │                    │     (ZADD scores)   │                   │
        │                    │                     │                   │
        │ 11. Return success │                     │                   │
        │ ◄──────────────────│                     │                   │
        │                    │                     │                   │
        │                    │  12. Publish update │                   │
        │                    │ ───────────────────►│                   │
        │                    │     (PUBLISH        │                   │
        │                    │      score_updates) │                   │
        │                    │                     │                   │
    ════╪════════════════════╪═════════════════════╪═══════════════════╪════
        │                    │                     │                   │
        │     ┌──────────────┴──────────────┐      │                   │
        │     │   WEBSOCKET BROADCAST       │      │                   │
        │     │   (to all connected clients)│      │                   │
        │     └──────────────┬──────────────┘      │                   │
        │                    │                     │                   │
        │ 13. SCORE_UPDATE   │                     │                   │
        │     event via WS   │                     │                   │
        │ ◄──────────────────│                     │                   │
        │                    │                     │                   │
    ────┴────────────────────┴─────────────────────┴───────────────────┴────


┌──────────────────────────────────────────────────────────────────────────────┐
│                       WEBSOCKET CONNECTION FLOW                               │
└──────────────────────────────────────────────────────────────────────────────┘

    ┌────────┐         ┌────────────┐         ┌─────────┐
    │ Client │         │ API Server │         │  Redis  │
    └───┬────┘         └─────┬──────┘         └────┬────┘
        │                    │                     │
        │  1. WebSocket      │                     │
        │     Upgrade        │                     │
        │ ──────────────────►│                     │
        │                    │                     │
        │                    │  2. Validate JWT    │
        │                    │                     │
        │  3. Connection     │                     │
        │     Established    │                     │
        │ ◄─────────────────►│                     │
        │                    │                     │
        │                    │  4. Get top 10      │
        │                    │ ───────────────────►│
        │                    │     (ZREVRANGE      │
        │                    │      scores 0 9)    │
        │                    │ ◄───────────────────│
        │                    │                     │
        │  5. INITIAL_STATE  │                     │
        │ ◄──────────────────│                     │
        │                    │                     │
        │                    │  6. Subscribe to    │
        │                    │     updates channel │
        │                    │ ───────────────────►│
        │                    │     (SUBSCRIBE      │
        │                    │      score_updates) │
        │                    │                     │
        │    ════════════════════════════════      │
        │    ║  Connection stays open for   ║      │
        │    ║  real-time updates           ║      │
        │    ════════════════════════════════      │
        │                    │                     │
    ────┴────────────────────┴─────────────────────┴────
```

---

## Security Considerations

### 1. Action Token Validation

```typescript
async function validateActionToken(token: string, userId: string): Promise<boolean> {
  // 1. Verify signature
  const payload = jwt.verify(token, ACTION_TOKEN_SECRET);

  // 2. Check expiration
  if (Date.now() > payload.expiresAt * 1000) {
    throw new Error('Token expired');
  }

  // 3. Check user match
  if (payload.userId !== userId) {
    throw new Error('User mismatch');
  }

  // 4. Check token not already used (atomic operation)
  const wasDeleted = await redis.del(`action:${payload.actionId}`);
  if (wasDeleted === 0) {
    throw new Error('Token already used or invalid');
  }

  return true;
}
```

### 2. Rate Limiting

- **Token requests**: 10 per minute per user
- **Score updates**: 30 per minute per user
- **WebSocket connections**: 3 per user

### 3. Request Signing

For additional security, score update requests include an HMAC signature:

```typescript
const signature = crypto
  .createHmac('sha256', userSecret)
  .update(`${actionId}:${scoreIncrement}:${timestamp}`)
  .digest('hex');
```

### 4. Idempotency

Each score update request includes an `X-Request-Id` header. The server tracks processed request IDs to prevent duplicate processing.

---

## Additional Improvements

### 1. Leaderboard Caching Strategy

**Current Implementation:**
- Redis Sorted Set for O(log N) insertions and O(1) top-10 retrieval

**Recommended Enhancement:**
- Implement a tiered caching system:
  - L1: In-memory cache (refreshed every 1 second) for read-heavy workloads
  - L2: Redis sorted set (real-time source of truth)
  - L3: PostgreSQL (persistent storage, synced every minute)

### 2. Anti-Cheat Measures

**Additional measures to consider:**
- **Server-side action validation**: Verify that the action claimed by the client actually occurred (e.g., check game state, verify task completion server-side)
- **Anomaly detection**: Flag unusual score patterns (e.g., too many points in short time)
- **Score increment caps**: Enforce maximum score per action based on action type
- **Client fingerprinting**: Track device/browser fingerprints to detect multi-accounting

### 3. Scalability Improvements

**For high-traffic scenarios:**
- **Horizontal scaling**: Use Redis Cluster for distributed caching
- **Event sourcing**: Store all score events for audit trail and replay capability
- **CQRS pattern**: Separate read and write models for better performance
- **Message queue**: Use Kafka/RabbitMQ for async score processing during peak loads

### 4. Monitoring & Observability

**Recommended metrics:**
- Score update latency (p50, p95, p99)
- WebSocket connection count and churn rate
- Token validation failure rate
- Rate limit hit frequency
- Leaderboard cache hit ratio

### 5. Graceful Degradation

**Fallback strategies:**
- If Redis is unavailable, fall back to PostgreSQL for leaderboard
- If WebSocket fails, client polls `/api/v1/scores/top` every 5 seconds
- Circuit breaker pattern for external service dependencies

### 6. Data Consistency

**Ensure consistency with:**
- Optimistic locking for concurrent score updates
- Transaction support for multi-step operations
- Eventual consistency model with reconciliation jobs

---

## Implementation Notes for Backend Team

1. **Technology Stack Recommendation:**
   - Runtime: Node.js with TypeScript
   - Framework: Express.js or Fastify
   - Database: PostgreSQL with Prisma ORM
   - Cache: Redis with ioredis client
   - WebSocket: Socket.io or ws library
   - Authentication: jsonwebtoken library

2. **Database Schema:**
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(50) UNIQUE NOT NULL,
  score BIGINT DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_score ON users(score DESC);

CREATE TABLE action_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action_id VARCHAR(100) UNIQUE NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  score_increment INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
```

3. **Redis Keys:**
   - `leaderboard:top10` - Sorted set for top scores
   - `action:{actionId}` - Action token tracking (TTL: 5 min)
   - `ratelimit:token:{userId}` - Rate limit counter
   - `ratelimit:score:{userId}` - Rate limit counter

---

## Version History

| Version | Date | Description |
|---------|------|-------------|
| 1.0.0 | 2024-01-15 | Initial specification |
