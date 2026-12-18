FROM node:20-slim
WORKDIR /app
COPY . .
ENV PORT=8000
EXPOSE 8000
RUN mkdir -p data && chown -R node data
USER node
CMD ["node", "app/serve2.js"]
