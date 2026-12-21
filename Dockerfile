FROM node:24-alpine AS site
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web .
RUN npm run build

FROM maven:3.9-eclipse-temurin-21 AS servidor
WORKDIR /app
COPY backend-springboot/Projeto/pom.xml .
RUN mvn -B dependency:go-offline
COPY backend-springboot/Projeto/src src
COPY --from=site /web/dist src/main/resources/static
RUN mvn -B clean package -DskipTests

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=servidor /app/target/*.jar app.jar
ENV TZ=America/Sao_Paulo
USER 1000
EXPOSE 8080
ENTRYPOINT ["java", "-XX:+UseSerialGC", "-XX:MaxRAMPercentage=50", "-Xss512k", "-jar", "app.jar"]
