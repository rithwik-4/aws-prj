# Redis Setup Guide

## Why Redis is Failing

Redis is failing because either:
1. **No Redis URL configured** - `UPSTASH_REDIS_URL` is missing in your `.env` file
2. **Invalid URL format** - The URL doesn't match expected format
3. **Connection refused** - Redis service is not accessible

## Good News! 🎉

**Your app works perfectly without Redis!** Redis is only used for:
- Caching featured products (performance optimization)
- Storing refresh tokens (alternative to database)

The app will work fine without Redis - these features will just use the database instead.

## Setup Options

### Option 1: Use Upstash (Recommended - Free Cloud Redis)

1. Go to [https://upstash.com](https://upstash.com)
2. Sign up for free account
3. Create a new Redis database
4. Copy the **REST URL** (it looks like: `https://xxxxx.upstash.io`)
5. Add to your `.env` file:
   ```env
   UPSTASH_REDIS_URL=https://your-redis-url.upstash.io
   ```

### Option 2: Disable Redis (Simplest)

If you don't need caching right now:
- Just leave `UPSTASH_REDIS_URL` empty or remove it from `.env`
- The app will work fine without Redis

### Option 3: Local Redis (For Development)

1. Install Redis: [https://redis.io/download](https://redis.io/download)
2. Start Redis server: `redis-server`
3. Add to `.env`:
   ```env
   UPSTASH_REDIS_URL=redis://localhost:6379
   ```

## What Redis Does in This App

- **Featured Products Caching**: Speeds up loading featured products
- **Refresh Token Storage**: Stores JWT refresh tokens (alternative to database)

Both features have fallbacks to work without Redis, so your app is fully functional!

## Current Status

Your app is working correctly even with Redis disabled. The warning messages are just informational - they don't break anything.

