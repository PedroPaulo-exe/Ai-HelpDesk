# ---------- Etapa 1: build ----------
FROM maven:3.9-eclipse-temurin-25 AS build
WORKDIR /app

# Baixa as dependencias primeiro (fica em cache se o pom.xml nao mudar)
COPY pom.xml .
RUN mvn -B dependency:go-offline

# Copia o codigo e gera o .jar
COPY src ./src
RUN mvn -B package -DskipTests

# ---------- Etapa 2: runtime ----------
FROM eclipse-temurin:25-jre
WORKDIR /app

RUN useradd --system --create-home helpdesk
USER helpdesk

COPY --from=build /app/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]
