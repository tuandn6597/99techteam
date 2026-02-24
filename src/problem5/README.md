# Problem 5: A Crude Server

Express.js + TypeScript CRUD API with MongoDB.

## Setup

```bash
npm install
```

## Run

```bash
# Set MongoDB URI (optional, defaults to localhost)
export MONGODB_URI=mongodb://localhost:27017/crude_server

# Development
npm run dev

# Production
npm run build && npm start
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /resources | Create a resource |
| GET | /resources | List resources (with filters) |
| GET | /resources/:id | Get resource details |
| PUT | /resources/:id | Update a resource |
| DELETE | /resources/:id | Delete a resource |

## Filters (GET /resources)

- `name` - Filter by name (partial match)
- `status` - Filter by status
- `limit` - Results per page (default: 10)
- `offset` - Pagination offset

## Example

```bash
# Create
curl -X POST http://localhost:3000/resources -H "Content-Type: application/json" -d '{"name":"Test"}'

# List
curl "http://localhost:3000/resources?status=active"

# Get
curl http://localhost:3000/resources/<id>

# Update
curl -X PUT http://localhost:3000/resources/<id> -H "Content-Type: application/json" -d '{"name":"Updated"}'

# Delete
curl -X DELETE http://localhost:3000/resources/<id>
```
