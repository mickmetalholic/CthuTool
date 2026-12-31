package main

import (
	"context"
	"errors"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/mickmetalholic/CthuTool/apps/api/internal/database"
	"github.com/mickmetalholic/CthuTool/apps/api/internal/httpapi"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracehttp"
	"go.opentelemetry.io/otel/sdk/trace"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stdout, nil)))
	if err := loadLocalEnv(); err != nil {
		slog.Error("cannot load local settings", "reason", err)
		os.Exit(1)
	}
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()
	if err := run(ctx, os.Args[1:]); err != nil {
		slog.Error("api failed", "reason", err)
		os.Exit(1)
	}
}

// pnpm runs the API and its migration command from apps/api. Keep Compose-only
// settings out of the process environment and honor explicit shell overrides.
func loadLocalEnv() error {
	settings, err := godotenv.Read(".env")
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	if err != nil {
		// Parser errors can contain the offending line, including credentials.
		return errors.New("check .env syntax and file permissions")
	}
	for _, key := range []string{"DATABASE_URL", "API_ADDR", "HOMEPAGE_FILE", "HOMEPAGE_LOCAL_METRICS", "OTEL_EXPORTER_OTLP_ENDPOINT", "OTEL_EXPORTER_OTLP_TRACES_ENDPOINT", "OTEL_SDK_DISABLED"} {
		if _, set := os.LookupEnv(key); set {
			continue
		}
		if value, ok := settings[key]; ok {
			if err := os.Setenv(key, value); err != nil {
				return errors.New("invalid .env value for " + key)
			}
		}
	}
	return nil
}

func run(ctx context.Context, args []string) error {
	var check func(context.Context) error
	migrate := len(args) == 1 && args[0] == "migrate"
	if len(args) > 0 && !migrate {
		return errors.New("usage: api [migrate]")
	}
	if url := os.Getenv("DATABASE_URL"); url != "" {
		pool, err := pgxpool.New(ctx, url)
		if err != nil {
			return errors.New("invalid DATABASE_URL")
		}
		defer pool.Close()
		if migrate {
			if database.Migrate(ctx, pool) != nil {
				return errors.New("database migration failed")
			}
			return nil
		}
		check = database.Probe(pool)
	} else if migrate {
		return errors.New("DATABASE_URL required for migrations")
	}
	if !strings.EqualFold(os.Getenv("OTEL_SDK_DISABLED"), "true") && (os.Getenv("OTEL_EXPORTER_OTLP_ENDPOINT") != "" || os.Getenv("OTEL_EXPORTER_OTLP_TRACES_ENDPOINT") != "") {
		exporter, err := otlptracehttp.New(ctx)
		if err != nil {
			return errors.New("cannot configure OTLP")
		}
		provider := trace.NewTracerProvider(trace.WithBatcher(exporter))
		otel.SetTracerProvider(provider)
		defer func() {
			flush, cancel := context.WithTimeout(context.Background(), 3*time.Second)
			defer cancel()
			provider.Shutdown(flush)
		}()
	}
	address := os.Getenv("API_ADDR")
	if address == "" {
		address = "127.0.0.1:8080"
	}
	l, err := net.Listen("tcp", address)
	if err != nil {
		return err
	}
	file, local := os.Getenv("HOMEPAGE_FILE"), os.Getenv("HOMEPAGE_LOCAL_METRICS")
	if os.Getenv("HOMEPAGE_DEV") == "1" {
		if file == "" {
			if _, err := os.Stat("homepage.local.json"); err == nil {
				file = "homepage.local.json"
			}
		}
		if local == "" {
			local = "1"
		}
	}
	handler, err := httpapi.NewHomepage(ctx, check, file, local == "1")
	if err != nil {
		l.Close()
		return err
	}
	return serve(ctx, l, handler)
}

func serve(ctx context.Context, l net.Listener, h http.Handler) error {
	srv := http.Server{Handler: h, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 15 * time.Second, IdleTimeout: 60 * time.Second}
	done := make(chan error, 1)
	go func() { done <- srv.Serve(l) }()
	select {
	case err := <-done:
		return err
	case <-ctx.Done():
		drain, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		return srv.Shutdown(drain)
	}
}
