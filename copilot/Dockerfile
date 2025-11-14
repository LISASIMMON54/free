FROM node:20-alpine
WORKDIR /app

# copy package files first for faster rebuilds
COPY package*.json ./
RUN npm ci --only=production

# copy source
COPY . .

# listen on PORT env (default 3000 in code)
ENV PORT=3000

CMD ["node", "src/index.js"]
