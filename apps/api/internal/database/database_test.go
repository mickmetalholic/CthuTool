//go:build integration

package database

import (
	"errors"
	"os"
	"testing"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

func TestMigrationAndRollback(t *testing.T) {
	url := os.Getenv("TEST_DATABASE_URL")
	if url == "" {
		t.Skip("requires disposable TEST_DATABASE_URL")
	}
	ctx := t.Context()
	pool, err := pgxpool.New(ctx, url)
	if err != nil {
		t.Fatal("invalid test database")
	}
	defer pool.Close()
	// The same test also supports repeated runs against a migrated test database.
	var exists bool
	if err := pool.QueryRow(ctx, "SELECT to_regnamespace('cthutool') IS NOT NULL").Scan(&exists); err != nil {
		t.Fatal(err)
	}
	if !exists && Probe(pool)(ctx) == nil {
		t.Fatal("unmigrated database reported ready")
	}
	for range 2 {
		if err := Migrate(ctx, pool); err != nil {
			t.Fatal(err)
		}
	}
	if err := Probe(pool)(ctx); err != nil {
		t.Fatal(err)
	}
	rollback := errors.New("simulate failure")
	err = pgx.BeginFunc(ctx, pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, "CREATE TABLE cthutool.rollback_test(id integer)"); err != nil {
			return err
		}
		return rollback
	})
	if !errors.Is(err, rollback) {
		t.Fatal(err)
	}
	var gone bool
	if err := pool.QueryRow(ctx, "SELECT to_regclass('cthutool.rollback_test') IS NULL").Scan(&gone); err != nil || !gone {
		t.Fatal("transaction leaked", err)
	}
}
