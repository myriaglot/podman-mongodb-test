# Podman MongoDB Connectivity Test

This repository contains a small containerized application for testing whether a container started with Podman Compose can connect to a MongoDB database.

The test uses the service definition in `docker-compose.yml`. Podman Compose injects the MongoDB connection string at runtime through the `MONGODB_URI` environment variable, so the URI does not need to be stored in the container image.

## Configuration

The environment template must define `MONGODB_URI`:

```dotenv
MONGODB_URI=mongodb+srv://username:password@cluster-host/database?tls=true&authSource=admin
```

Copy the example to a local `.env` file and replace the placeholder with the real MongoDB connection string:

```powershell
Copy-Item .env.example .env
```

Do not commit `.env`. It contains credentials and should not be copied into the Docker build context or image.

## Run the connectivity test

Build and start the container with:

```powershell
podman-compose up --build
```

`podman-compose` reads `docker-compose.yml`, supplies `MONGODB_URI` to the container at runtime, and starts the application. Check the container output to see whether the application successfully connects to MongoDB.

To stop the test:

```powershell
podman-compose down
```

## Purpose of the Mongoose test

This small Mongoose script is used to compare MongoDB connectivity with `podman run` and `podman-compose`. If the connection works with `podman run` but fails or times out with `podman-compose`, the test shows that the problem is the Compose network rather than Mongoose, the connection string, or DigitalOcean MongoDB.

Podman Compose normally creates a separate bridge network. In this setup, that network can use a different route or public egress IP, which may not be accepted by DigitalOcean's trusted sources. Adding the following setting makes the Compose container use the host network path instead:

```yaml
network_mode: host
```

This makes `podman-compose` behave like the working host-network test and is necessary here to avoid the Compose bridge that blocks the MongoDB connection.

Result summary:

- `podman run` works but `podman-compose` fails: the Compose network is the likely cause, so use `network_mode: host`.
- Both fail: check the MongoDB URI, TLS, DNS, firewall, and DigitalOcean trusted sources.
- Both work: investigate the original application's configuration.

## What a failure can mean

A failed connection does not always mean the URI is wrong. Also check:

- DNS resolution from inside the container;
- network access from the Podman host or Podman machine;
- TLS options in the MongoDB URI;
- the MongoDB username and password;
- whether the container's public egress IP is allowed by the database provider.

The application must not print the full MongoDB URI because it may contain credentials.
