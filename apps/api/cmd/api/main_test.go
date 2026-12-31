package main

import (
	"context"
	"net"
	"net/http"
	"testing"
	"time"
)

func TestShutdown(t *testing.T) {
	l, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		t.Fatal(err)
	}
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	done := make(chan error, 1)
	go func() {
		done <- serve(ctx, l, http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) { cancel(); w.WriteHeader(204) }))
	}()
	c := http.Client{Timeout: time.Second}
	res, err := c.Get("http://" + l.Addr().String())
	if err != nil {
		t.Fatal(err)
	}
	res.Body.Close()
	if res.StatusCode != 204 {
		t.Fatal(res.Status)
	}
	if err := <-done; err != nil {
		t.Fatal(err)
	}
}
func TestMigrateRequiresURL(t *testing.T) {
	t.Setenv("DATABASE_URL", "")
	if run(t.Context(), []string{"migrate"}) == nil {
		t.Fatal("missing configuration")
	}
}

func TestRun(t *testing.T) {
	t.Setenv("OTEL_SDK_DISABLED", "false")
	t.Setenv("DATABASE_URL", "postgres://127.0.0.1:1/db")
	t.Setenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:4318")
	t.Setenv("API_ADDR", "invalid")
	if run(t.Context(), nil) == nil {
		t.Fatal("invalid address")
	}
	t.Setenv("API_ADDR", "127.0.0.1:0")
	t.Setenv("OTEL_EXPORTER_OTLP_ENDPOINT", "")
	t.Setenv("OTEL_EXPORTER_OTLP_TRACES_ENDPOINT", "")
	ctx, cancel := context.WithCancel(t.Context())
	cancel()
	if err := run(ctx, nil); err != nil {
		t.Fatal(err)
	}
	if run(ctx, []string{"invalid"}) == nil {
		t.Fatal("invalid command")
	}
	if run(ctx, []string{"migrate"}) == nil {
		t.Fatal("migration on canceled context")
	}
	t.Setenv("DATABASE_URL", ":bad url")
	if run(ctx, nil) == nil {
		t.Fatal("invalid database URL")
	}
}
