#!/bin/bash
echo "Starting volume refresh..."

cd ..

# stop all containers
docker compose down
docker compose --profile messaging down

# remove all volumes on this project
docker volume rm do-an_postgres_data do-an_rocketchat_mongodb_data

# start all containers
docker compose up -d
docker compose --profile messaging up -d rocketchat