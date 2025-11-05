# Redis Caching Application

A Node.js + Express application that demonstrates Redis caching with invalidation for CRUD operations.

## Features

- ✅ **GET /items** - Fetch all items with Redis caching
- ✅ **POST /items** - Add new item and invalidate cache
- ✅ **PUT /items/:id** - Update item and invalidate cache  
- ✅ **DELETE /items/:id** - Delete item and invalidate cache
- ✅ Cache TTL (Time To Live) of 1 minute
- ✅ Clear console logging for cache hits/misses
- ✅ Proper error handling and validation
- ✅ Utility endpoints for cache management

## Prerequisites

- Node.js (v14 or higher)
- Redis server
- npm or yarn

## Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd redis-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start Redis server**
   
   **Option A: Using Homebrew (macOS)**
   ```bash
   # Install Redis if not already installed
   brew install redis
   
   # Start Redis server
   brew services start redis
   
   # Or run Redis temporarily
   redis-server
   ```
   
   **Option B: Using Docker**
   ```bash
   docker run -d -p 6379:6379 --name redis redis:alpine
   ```
   
   **Option C: Redis Cloud**
   - Sign up for a free Redis Cloud account
   - Update the Redis configuration in `server.js` with your cloud credentials

## Usage

1. **Start the application**
   ```bash
   # Development mode (with auto-restart)
   npm run dev
   
   # Production mode
   npm start
   ```

2. **Test the API endpoints**

   The server will run on `http://localhost:3000`

### API Endpoints

#### Core CRUD Operations

**GET /items** - Fetch all items
```bash
curl http://localhost:3000/items
```

**POST /items** - Add a new item
```bash
curl -X POST http://localhost:3000/items \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Smartphone", 
    "category": "Electronics", 
    "price": 699.99
  }'
```

**PUT /items/:id** - Update an item
```bash
curl -X PUT http://localhost:3000/items/1 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Gaming Laptop", 
    "price": 1299.99
  }'
```

**DELETE /items/:id** - Delete an item
```bash
curl -X DELETE http://localhost:3000/items/1
```

#### Utility Endpoints

**GET /health** - Health check
```bash
curl http://localhost:3000/health
```

**GET /cache/status** - Check cache status
```bash
curl http://localhost:3000/cache/status
```

**DELETE /cache/clear** - Clear cache manually
```bash
curl -X DELETE http://localhost:3000/cache/clear
```

## Testing the Caching Behavior

1. **First GET request** - Data fetched from database and cached
   ```bash
   curl http://localhost:3000/items
   # Check console: "Cache MISS - Fetching from database"
   ```

2. **Second GET request** - Data returned from Redis cache
   ```bash
   curl http://localhost:3000/items
   # Check console: "Cache HIT - Returning data from Redis"
   ```

3. **Add/Update/Delete item** - Cache gets invalidated
   ```bash
   curl -X POST http://localhost:3000/items \
     -H "Content-Type: application/json" \
     -d '{"name": "New Item", "category": "Test", "price": 50}'
   # Check console: "Cache invalidated - items:all key deleted"
   ```

4. **Next GET request** - Cache miss again, data re-cached
   ```bash
   curl http://localhost:3000/items
   # Check console: "Cache MISS - Fetching from database"
   ```

## Cache Configuration

- **Cache Key**: `items:all`
- **TTL**: 60 seconds (1 minute)
- **Invalidation**: Automatic on POST, PUT, DELETE operations

## Sample Data

The application starts with these sample items:
```json
[
  { "id": 1, "name": "Laptop", "category": "Electronics", "price": 999.99 },
  { "id": 2, "name": "Book", "category": "Education", "price": 19.99 },
  { "id": 3, "name": "Coffee Mug", "category": "Kitchen", "price": 9.99 }
]
```

## Project Structure

```
redis-app/
├── server.js          # Main application file
├── package.json       # Dependencies and scripts
├── README.md         # This file
└── test-requests.http # HTTP requests for testing (optional)
```

## Console Output Examples

### Cache Miss (First Request)
```
📥 GET /items request received
💾 Cache MISS - Fetching from database
💾 Data cached in Redis with 60s TTL
```

### Cache Hit (Subsequent Requests)
```
📥 GET /items request received
🎯 Cache HIT - Returning data from Redis
```

### Cache Invalidation (After Modifications)
```
📥 POST /items request received
✅ Added new item with ID: 4
🗑️  Cache invalidated - items:all key deleted
```

## Troubleshooting

### Redis Connection Issues
- Ensure Redis server is running: `redis-cli ping` should return `PONG`
- Check Redis logs: `redis-cli monitor`
- Verify connection settings in `server.js`

### Port Already in Use
```bash
# Kill process using port 3000
lsof -ti:3000 | xargs kill -9

# Or use a different port
PORT=3001 npm start
```

### Dependencies Issues
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

## Architecture Notes

- **Database**: In-memory JavaScript array (easily replaceable with real DB)
- **Caching**: Redis with automatic TTL and manual invalidation
- **Error Handling**: Comprehensive error responses and logging
- **Validation**: Input validation for all POST/PUT operations
- **Monitoring**: Console logs for all cache operations

## Next Steps

To extend this application:
1. Replace in-memory array with a real database (MongoDB, PostgreSQL, etc.)
2. Add authentication and authorization
3. Implement more sophisticated caching strategies
4. Add unit and integration tests
5. Add Docker support
6. Implement Redis clustering for production

## License

MIT
