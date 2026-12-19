# Build stage
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn clean package -DskipTests

# Run stage
FROM eclipse-temurin:25-jre-noble
WORKDIR /app
RUN groupadd --system localite && useradd --system --gid localite --create-home localite \
    && mkdir -p /app/.localite-media && chown -R localite:localite /app
COPY --from=build --chown=localite:localite /app/target/localite-backend-0.0.1-SNAPSHOT.jar app.jar
USER localite

ENV PORT=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD curl -fsS "http://127.0.0.1:${PORT}/actuator/health" || exit 1

ENTRYPOINT ["sh", "-c", "exec java -Dserver.port=${PORT} -jar app.jar"]
