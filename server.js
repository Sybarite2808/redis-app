const express = require('express');
const Redis = require('ioredis');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

// Redis client setup
const redis = new Redis({
  host: 'localhost',
  port: 6379,
  retryDelayOnFailover: 100,
  lazyConnect: true
});

// Middleware
app.use(cors());
app.use(express.json());

// In-memory database simulation
let itemsDB = [
  { id: 1, name: 'Laptop', category: 'Electronics', price: 999.99 },
  { id: 2, name: 'Book', category: 'Education', price: 19.99 },
  { id: 3, name: 'Coffee Mug', category: 'Kitchen', price: 9.99 }
];

// Redis connection events
redis.on('connect', () => {
  console.log('✅ Connected to Redis');
});

redis.on('error', (err) => {
  console.error('❌ Redis connection error:', err);
});

// Cache configuration
const CACHE_KEY = 'items:all';
const CACHE_TTL = 60; // 1 minute TTL

// Helper function to get next ID
const getNextId = () => {
  return itemsDB.length > 0 ? Math.max(...itemsDB.map(item => item.id)) + 1 : 1;
};

// GET /items - Fetch all items with caching
app.get('/items', async (req, res) => {
  try {
    console.log('📥 GET /items request received');
    
    // Try to get data from Redis cache
    const cachedItems = await redis.get(CACHE_KEY);
    
    if (cachedItems) {
      console.log('🎯 Cache HIT - Returning data from Redis');
      return res.json({
        success: true,
        source: 'cache',
        data: JSON.parse(cachedItems),
        message: 'Data retrieved from cache'
      });
    }
    
    // Cache miss - fetch from database
    console.log('💾 Cache MISS - Fetching from database');
    
    // Simulate database query delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const items = [...itemsDB]; // Clone the array
    
    // Cache the data in Redis with TTL
    await redis.setex(CACHE_KEY, CACHE_TTL, JSON.stringify(items));
    console.log(`💾 Data cached in Redis with ${CACHE_TTL}s TTL`);
    
    res.json({
      success: true,
      source: 'database',
      data: items,
      message: 'Data retrieved from database and cached'
    });
    
  } catch (error) {
    console.error('❌ Error in GET /items:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// POST /items - Add new item and invalidate cache
app.post('/items', async (req, res) => {
  try {
    console.log('📥 POST /items request received');
    
    const { name, category, price } = req.body;
    
    // Validate required fields
    if (!name || !category || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: name, category, price'
      });
    }
    
    // Create new item
    const newItem = {
      id: getNextId(),
      name: String(name).trim(),
      category: String(category).trim(),
      price: parseFloat(price)
    };
    
    // Validate price
    if (isNaN(newItem.price) || newItem.price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Price must be a valid positive number'
      });
    }
    
    // Add to database
    itemsDB.push(newItem);
    console.log(`✅ Added new item with ID: ${newItem.id}`);
    
    // Invalidate cache
    const deletedKeys = await redis.del(CACHE_KEY);
    if (deletedKeys > 0) {
      console.log('🗑️  Cache invalidated - items:all key deleted');
    } else {
      console.log('ℹ️  No cache to invalidate');
    }
    
    res.status(201).json({
      success: true,
      data: newItem,
      message: 'Item added successfully and cache invalidated'
    });
    
  } catch (error) {
    console.error('❌ Error in POST /items:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// PUT /items/:id - Update item and invalidate cache
app.put('/items/:id', async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);
    console.log(`📥 PUT /items/${itemId} request received`);
    
    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }
    
    const { name, category, price } = req.body;
    
    // Find item index
    const itemIndex = itemsDB.findIndex(item => item.id === itemId);
    
    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }
    
    // Update item with provided fields
    const updatedItem = { ...itemsDB[itemIndex] };
    
    if (name !== undefined) {
      updatedItem.name = String(name).trim();
    }
    if (category !== undefined) {
      updatedItem.category = String(category).trim();
    }
    if (price !== undefined) {
      const numPrice = parseFloat(price);
      if (isNaN(numPrice) || numPrice < 0) {
        return res.status(400).json({
          success: false,
          message: 'Price must be a valid positive number'
        });
      }
      updatedItem.price = numPrice;
    }
    
    // Update in database
    itemsDB[itemIndex] = updatedItem;
    console.log(`✅ Updated item with ID: ${itemId}`);
    
    // Invalidate cache
    const deletedKeys = await redis.del(CACHE_KEY);
    if (deletedKeys > 0) {
      console.log('🗑️  Cache invalidated - items:all key deleted');
    } else {
      console.log('ℹ️  No cache to invalidate');
    }
    
    res.json({
      success: true,
      data: updatedItem,
      message: 'Item updated successfully and cache invalidated'
    });
    
  } catch (error) {
    console.error('❌ Error in PUT /items/:id:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// DELETE /items/:id - Delete item and invalidate cache
app.delete('/items/:id', async (req, res) => {
  try {
    const itemId = parseInt(req.params.id);
    console.log(`📥 DELETE /items/${itemId} request received`);
    
    if (isNaN(itemId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid item ID'
      });
    }
    
    // Find item index
    const itemIndex = itemsDB.findIndex(item => item.id === itemId);
    
    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }
    
    // Remove item from database
    const deletedItem = itemsDB.splice(itemIndex, 1)[0];
    console.log(`✅ Deleted item with ID: ${itemId}`);
    
    // Invalidate cache
    const deletedKeys = await redis.del(CACHE_KEY);
    if (deletedKeys > 0) {
      console.log('🗑️  Cache invalidated - items:all key deleted');
    } else {
      console.log('ℹ️  No cache to invalidate');
    }
    
    res.json({
      success: true,
      data: deletedItem,
      message: 'Item deleted successfully and cache invalidated'
    });
    
  } catch (error) {
    console.error('❌ Error in DELETE /items/:id:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error.message
    });
  }
});

// GET /cache/status - Check cache status (utility endpoint)
app.get('/cache/status', async (req, res) => {
  try {
    const cachedItems = await redis.get(CACHE_KEY);
    const ttl = await redis.ttl(CACHE_KEY);
    
    res.json({
      success: true,
      cache: {
        exists: !!cachedItems,
        ttl: ttl > 0 ? ttl : null,
        key: CACHE_KEY,
        data: cachedItems ? JSON.parse(cachedItems) : null
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error checking cache status',
      error: error.message
    });
  }
});

// GET /cache/clear - Clear cache (utility endpoint)
app.delete('/cache/clear', async (req, res) => {
  try {
    const deletedKeys = await redis.del(CACHE_KEY);
    res.json({
      success: true,
      message: `Cache cleared. ${deletedKeys} key(s) deleted.`
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error clearing cache',
      error: error.message
    });
  }
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
    redis: redis.status
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error',
    error: err.message
  });
});

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🔄 Shutting down gracefully...');
  try {
    await redis.quit();
    console.log('✅ Redis connection closed');
  } catch (error) {
    console.error('❌ Error closing Redis connection:', error);
  }
  process.exit(0);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📋 Items API: http://localhost:${PORT}/items`);
});

module.exports = app;
