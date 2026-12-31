package httpapi

import (
	"context"
	"log/slog"
	"net/http"
	"regexp"
	"time"

	"github.com/felixge/httpsnoop"
	"github.com/google/uuid"
	"github.com/prometheus/client_golang/prometheus"
	"github.com/prometheus/client_golang/prometheus/promhttp"
	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"
)

type server struct {
	home   *homepage
	check  func(context.Context) error
	ready  prometheus.Gauge
	limits limiter
}
type requestKey struct{}
type requestInfo struct{ id, addr string }

var validID = regexp.MustCompile("^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$")

func requestID(r *http.Request) string {
	for _, key := range []string{"X-Request-ID", "X-Correlation-ID"} {
		if id := r.Header.Get(key); validID.MatchString(id) {
			return id
		}
	}
	return uuid.NewString()
}

func New(check func(context.Context) error) http.Handler {
	return newHandler(check, &homepage{})
}
func newHandler(check func(context.Context) error, home *homepage) http.Handler {
	metrics := newMetrics()
	s := &server{home: home, check: check, ready: metrics.ready}
	mux := http.NewServeMux()
	mux.Handle("GET /metrics", promhttp.HandlerFor(metrics.registry, promhttp.HandlerOpts{}))
	HandlerFromMux(NewStrictHandlerWithOptions(s, nil, StrictHTTPServerOptions{
		RequestErrorHandlerFunc:  func(w http.ResponseWriter, r *http.Request, _ error) { reject(w, r, 400, CLIENTEVENTINVALID) },
		ResponseErrorHandlerFunc: func(w http.ResponseWriter, r *http.Request, _ error) { http.Error(w, "internal error", 500) },
	}), mux)
	handler := otelhttp.NewHandler(limitBody(mux), "cthutool.api")
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id := requestID(r)
		w.Header().Set("X-Request-ID", id)
		w.Header().Set("Cache-Control", "no-store")
		ctx := context.WithValue(r.Context(), requestKey{}, requestInfo{id, r.RemoteAddr})
		m := httpsnoop.CaptureMetrics(handler, w, r.WithContext(ctx))
		route := metrics.record(r, m)
		slog.Info("request", "request_id", id, "route", route, "status", m.Code, "duration_ms", m.Duration.Milliseconds())
	})
}

func (s *server) Liveness(ctx context.Context, _ LivenessRequestObject) (LivenessResponseObject, error) {
	return Liveness200JSONResponse{Body: Health{Service: "backend", Status: "ok", Timestamp: time.Now().UTC()}, Headers: Liveness200ResponseHeaders{XRequestID: ctx.Value(requestKey{}).(requestInfo).id}}, nil
}
func (s *server) Readiness(ctx context.Context, _ ReadinessRequestObject) (ReadinessResponseObject, error) {
	id := ctx.Value(requestKey{}).(requestInfo).id
	body := Ready{Service: "backend", Status: "ready", Timestamp: time.Now().UTC()}
	if s.check != nil {
		ctx, cancel := context.WithTimeout(ctx, time.Second)
		defer cancel()
		body.Checks.Database = &DatabaseCheck{Status: "ok"}
		if s.check(ctx) != nil {
			body.Status = "unavailable"
			body.Checks.Database.Status = "unavailable"
			s.ready.Set(0)
			return Readiness503JSONResponse{Body: body, Headers: Readiness503ResponseHeaders{XRequestID: id}}, nil
		}
	}
	s.ready.Set(1)
	return Readiness200JSONResponse{ReadinessJSONResponse{Body: body, Headers: ReadinessResponseHeaders{XRequestID: id}}}, nil
}
