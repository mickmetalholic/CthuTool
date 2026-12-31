package main

import (
	"os"
	"strings"
	"testing"
)

func TestLocalEnv(t *testing.T) {
	t.Chdir(t.TempDir())
	// Do not let an inherited developer connection affect this test.
	t.Setenv("DATABASE_URL", "")
	if err := os.Unsetenv("DATABASE_URL"); err != nil {
		t.Fatal(err)
	}
	t.Setenv("API_ADDR", "127.0.0.1:9090")
	if err := loadLocalEnv(); err != nil {
		t.Fatal(err)
	}
	if _, ok := os.LookupEnv("DATABASE_URL"); ok {
		t.Fatal("missing .env must leave persistence disabled")
	}
	writeEnv(t, "API_ADDR=127.0.0.1:8080\nPOSTGRES_PASSWORD=fixture\nDATABASE_URL=postgres://user:${POSTGRES_PASSWORD}@localhost/test\n")
	if err := loadLocalEnv(); err != nil {
		t.Fatal(err)
	}
	if os.Getenv("DATABASE_URL") != "postgres://user:fixture@localhost/test" || os.Getenv("API_ADDR") != "127.0.0.1:9090" {
		t.Fatal("expected local database settings and the caller's listener")
	}
	t.Setenv("DATABASE_URL", "")
	if err := loadLocalEnv(); err != nil || os.Getenv("DATABASE_URL") != "" {
		t.Fatal("an explicit empty URL must override the file")
	}
}

func TestInvalidLocalEnv(t *testing.T) {
	t.Chdir(t.TempDir())
	writeEnv(t, "DATABASE_URL='sensitive-unclosed-value")
	if err := loadLocalEnv(); err == nil || strings.Contains(err.Error(), "sensitive") {
		t.Fatal("malformed settings must fail without exposing their contents")
	}
}

func writeEnv(t *testing.T, body string) {
	t.Helper()
	if err := os.WriteFile(".env", []byte(body), 0600); err != nil {
		t.Fatal(err)
	}
}
