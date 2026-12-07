# Build existing web and BFF artifacts before assembling this runtime; no demo/QA entrypoint.
FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node build/workspace-server ./build/workspace-server
COPY --chown=node:node build/workspace-web ./build/workspace-web
RUN mkdir /sessions && chown node:node /sessions && chmod 700 /sessions
USER node
EXPOSE 3000
CMD ["node", "build/workspace-server/server.mjs"]
