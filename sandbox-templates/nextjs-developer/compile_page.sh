#!/bin/bash

# Get the base URL from environment variable or default to localhost
BASE_URL=${NEXT_PUBLIC_SITE_URL:-"localhost:3000"}
PROTOCOL="http"

# Use HTTPS for production domains (not localhost)
if [[ "$BASE_URL" != "localhost:3000" && "$BASE_URL" != "127.0.0.1:3000" ]]; then
    PROTOCOL="https"
fi

FULL_URL="${PROTOCOL}://${BASE_URL}"

echo "Checking if Next.js app is running at $FULL_URL..."

# Check if the app is running
response=$(curl -s -o /dev/null -w "%{http_code}" "$FULL_URL")

if [ "$response" -eq 200 ]; then
    echo "✅ Next.js app is running and root page is compiled"
else
    echo "⏳ Waiting for Next.js app to start..."
    sleep 3
    response=$(curl -s -o /dev/null -w "%{http_code}" "$FULL_URL")
    
    if [ "$response" -eq 200 ]; then
        echo "✅ Next.js app is now running and root page is compiled"
    else
        echo "❌ Next.js app is not responding (HTTP $response)"
        exit 1
    fi
fi
