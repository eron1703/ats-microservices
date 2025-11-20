#!/bin/bash

# Generate TypeScript API clients from OpenAPI specs

SPECS_DIR="../../specs"
OUTPUT_DIR="./generated"

echo "Generating API clients from OpenAPI specs..."

# Generate clients for each service
npx openapi-typescript-codegen \
  --input "$SPECS_DIR/email-service.openapi.yaml" \
  --output "$OUTPUT_DIR/email-service" \
  --client axios

npx openapi-typescript-codegen \
  --input "$SPECS_DIR/parser-service.openapi.yaml" \
  --output "$OUTPUT_DIR/parser-service" \
  --client axios

npx openapi-typescript-codegen \
  --input "$SPECS_DIR/candidate-service.openapi.yaml" \
  --output "$OUTPUT_DIR/candidate-service" \
  --client axios

npx openapi-typescript-codegen \
  --input "$SPECS_DIR/job-service.openapi.yaml" \
  --output "$OUTPUT_DIR/job-service" \
  --client axios

npx openapi-typescript-codegen \
  --input "$SPECS_DIR/application-service.openapi.yaml" \
  --output "$OUTPUT_DIR/application-service" \
  --client axios

npx openapi-typescript-codegen \
  --input "$SPECS_DIR/matching-service.openapi.yaml" \
  --output "$OUTPUT_DIR/matching-service" \
  --client axios

npx openapi-typescript-codegen \
  --input "$SPECS_DIR/workflow-service.openapi.yaml" \
  --output "$OUTPUT_DIR/workflow-service" \
  --client axios

echo "API clients generated successfully!"
