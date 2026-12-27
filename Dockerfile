FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY . .

ENV NODE_ENV=production
ENV NO_OPEN=1
ENV PORT=7860
EXPOSE 7860
USER node

CMD ["node", "server.js"]
