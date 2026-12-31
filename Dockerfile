FROM node:24-alpine AS site
WORKDIR /web
COPY web/package.json web/package-lock.json ./
RUN npm ci
COPY web .
RUN npm run build && find dist/assets -name '*.js' -o -name '*.css' | xargs gzip -9 -k

FROM maven:3.10.2-eclipse-temurin-27 AS servidor
WORKDIR /app
COPY backend-springboot/Projeto/pom.xml .
RUN mvn -B dependency:go-offline
COPY backend-springboot/Projeto/src src
COPY --from=site /web/dist src/main/resources/static
RUN mvn -B clean package -DskipTests && java -Djarmode=tools -jar target/*.jar extract --destination /pronto && mv /pronto/*.jar /pronto/app.jar

FROM eclipse-temurin:21-jre-jammy
WORKDIR /app
COPY --from=servidor /pronto .
ENV TZ=America/Sao_Paulo
ENV JAVA_TOOL_OPTIONS="-XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:SharedArchiveFile=/app/app.jsa"
# Liga uma vez sem banco e guarda as classes já carregadas: o servidor acorda bem mais rápido no plano grátis
RUN JAVA_TOOL_OPTIONS= java -XX:+UseSerialGC -XX:ArchiveClassesAtExit=app.jsa -Dspring.context.exit=onRefresh -Dspring.flyway.enabled=false \
    -Dspring.jpa.hibernate.ddl-auto=none -Dspring.jpa.properties.hibernate.boot.allow_jdbc_metadata_access=false \
    -Dspring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect -jar app.jar
# Os testes já conferem tabelas e consultas; repetir isso ao ligar só atrasa
ENV JPA_DDL_AUTO=none SPRING_DATA_JPA_REPOSITORIES_BOOTSTRAPMODE=lazy
USER 1000
EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=50", "-Xss512k", "-jar", "app.jar"]
