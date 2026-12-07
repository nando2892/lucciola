FROM node:22-alpine
WORKDIR /app/piazza
COPY piazza/package.json piazza/package-lock.json ./
RUN npm ci --omit=dev
COPY piazza/ ./
COPY testi/ /app/testi/
USER node
EXPOSE 8787
CMD ["node", "src/server.js"]
