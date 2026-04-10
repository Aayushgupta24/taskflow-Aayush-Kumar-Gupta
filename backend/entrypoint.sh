#!/bin/sh

set -e

echo "Waiting for database to be ready..."
until nc -z db 5432; do
  sleep 1
done

echo "Database is up - running migrations"
npm run migrate:up

echo "Database is up - running seed"
# Only seed if a certain flag or if DB is empty? 
# For demo purposes, we'll run it, but we should handle it gracefully.
npm run seed || echo "Seed failed or already exists"

echo "Starting server..."
exec "$@"
