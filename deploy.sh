#!/bin/bash

echo "Starting deployment process..."

echo "Installing and building Frontend..."
cd Frontend
npm install
npm run build
cd ..

echo "Installing Backend/Login dependencies..."
cd Backend/Login
npm install
cd ../..

echo "Deployment tasks finished. You can now start the services."
