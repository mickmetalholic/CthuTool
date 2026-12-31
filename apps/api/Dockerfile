FROM golang:1.27.5-bookworm AS build
WORKDIR /src
COPY apps/api/go.mod apps/api/go.sum ./
RUN go mod download
COPY apps/api/ ./
RUN CGO_ENABLED=0 go build -trimpath -o /api ./cmd/api

FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /api /api
ENV API_ADDR=0.0.0.0:8080 OTEL_SERVICE_NAME=cthutool-api
EXPOSE 8080
ENTRYPOINT ["/api"]
