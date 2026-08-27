FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY . .

# Vite/Node setup will be added later:
# RUN apt-get install -y curl ca-certificates gnupg
# RUN curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
# RUN apt-get install -y nodejs
# COPY package*.json ./
# RUN npm install

EXPOSE 8000

# Temporary Python web server
CMD ["python3", "-m", "http.server", "8000", "--bind", "0.0.0.0"]