#!/usr/bin/env bash
set -euo pipefail

ENVIRONMENT="${1:-}"
if [[ -z "$ENVIRONMENT" ]]; then
  echo "Usage: $0 <environment>" >&2
  exit 1
fi

: "${SSH_HOST:?SSH_HOST is required}"
: "${SSH_USER:?SSH_USER is required}"
: "${SSH_PRIVATE_KEY:?SSH_PRIVATE_KEY is required}"
: "${STACK_NAME:?STACK_NAME is required}"
: "${FRONTEND_IMAGE:?FRONTEND_IMAGE is required}"
: "${BACKEND_IMAGE:?BACKEND_IMAGE is required}"

COMPOSE_FILE=${COMPOSE_FILE:-deploy/docker-compose.yml}
REMOTE_COMPOSE="/tmp/${STACK_NAME}-${ENVIRONMENT}.yml"

TEMP_KEY=$(mktemp)
trap 'rm -f "$TEMP_KEY"' EXIT
printf '%s\n' "$SSH_PRIVATE_KEY" > "$TEMP_KEY"
chmod 600 "$TEMP_KEY"

echo "Copying compose definition to $SSH_HOST" >&2
scp -i "$TEMP_KEY" -o StrictHostKeyChecking=no "$COMPOSE_FILE" "${SSH_USER}@${SSH_HOST}:$REMOTE_COMPOSE"

echo "Deploying stack $STACK_NAME on $ENVIRONMENT" >&2
ssh -i "$TEMP_KEY" -o StrictHostKeyChecking=no "${SSH_USER}@${SSH_HOST}" \
  "FRONTEND_IMAGE=${FRONTEND_IMAGE} BACKEND_IMAGE=${BACKEND_IMAGE} docker compose -f $REMOTE_COMPOSE -p ${STACK_NAME}_${ENVIRONMENT} up -d"

echo "Deployment completed." >&2
