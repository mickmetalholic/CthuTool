package database

import (
	"context"
	"embed"
	"errors"
	"io/fs"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/jackc/pgx/v5/stdlib"
	"github.com/mickmetalholic/CthuTool/apps/api/internal/database/queries"
	"github.com/pressly/goose/v3"
)

//go:embed migrations/*.sql
var migrations embed.FS

func Migrate(ctx context.Context, pool *pgxpool.Pool) error {
	db := stdlib.OpenDBFromPool(pool)
	defer db.Close()
	files, err := fs.Sub(migrations, "migrations")
	if err != nil {
		return err
	}
	provider, err := goose.NewProvider(goose.DialectPostgres, db, files)
	if err != nil {
		return err
	}
	_, err = provider.Up(ctx)
	return err
}

func Probe(pool *pgxpool.Pool) func(context.Context) error {
	q := queries.New(pool)
	return func(ctx context.Context) error {
		ready, err := q.SchemaReady(ctx)
		if err != nil {
			return err
		}
		if !ready {
			return errors.New("database migration required")
		}
		return nil
	}
}
