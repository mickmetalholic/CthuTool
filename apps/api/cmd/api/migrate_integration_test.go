//go:build integration

package main

import (
	"os"
	"testing"
)

func TestMigrationFromEnvFile(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("requires disposable TEST_DATABASE_URL")
	}
	t.Chdir(t.TempDir())
	t.Setenv("DATABASE_URL", "")
	if err := os.Unsetenv("DATABASE_URL"); err != nil {
		t.Fatal(err)
	}
	writeEnv(t, "DATABASE_URL='"+url+"'\n")
	if err := loadLocalEnv(); err != nil {
		t.Fatal(err)
	}
	if os.Getenv("DATABASE_URL") != url {
		t.Fatal("migration must target the disposable database")
	}
	if err := run(t.Context(), []string{"migrate"}); err != nil {
		t.Fatal(err)
	}
}
