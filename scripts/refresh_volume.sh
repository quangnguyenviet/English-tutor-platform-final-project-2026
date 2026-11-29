#!/bin/bash
echo "Starting volume refresh..."

cd ..

# stop all containers
docker compose down

# remove all volumes
docker volume rm $(docker volume ls -q)

# start all containers
docker compose up -d
docker compose --profile messaging up -d rocketchat