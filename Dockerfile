FROM node:22.22.0-bookworm-slim

RUN npm install --global npm@10.9.2
WORKDIR /app
COPY docker/ /opt/tracker/
COPY . .
ENV EXPO_NO_TELEMETRY=1
EXPOSE 8081
ENTRYPOINT ["/bin/sh", "/opt/tracker/entrypoint.sh"]
CMD ["npm", "start", "--", "--go", "--lan", "--port", "8081"]
