package httpapi

import (
	"net/http"
	"strconv"
	"strings"

	"github.com/felixge/httpsnoop"
	"github.com/prometheus/client_golang/prometheus"
)

type metrics struct {
	registry *prometheus.Registry
	ready    prometheus.Gauge
	requests *prometheus.CounterVec
	latency  *prometheus.HistogramVec
}

func newMetrics() *metrics {
	labels := []string{"method", "route", "status_class", "outcome"}
	m := &metrics{
		registry: prometheus.NewRegistry(),
		ready: prometheus.NewGauge(prometheus.GaugeOpts{
			Name: "readiness_status", Help: "Last observed readiness (1 ready, 0 unavailable).",
			ConstLabels: prometheus.Labels{"status": "ready"},
		}),
		requests: prometheus.NewCounterVec(prometheus.CounterOpts{Name: "http_requests_total", Help: "HTTP requests served."}, labels),
		latency:  prometheus.NewHistogramVec(prometheus.HistogramOpts{Name: "http_request_duration_seconds", Help: "HTTP response time."}, labels),
	}
	reg := prometheus.WrapRegistererWithPrefix("cthutool_backend_", prometheus.WrapRegistererWith(prometheus.Labels{"service": "backend"}, m.registry))
	reg.MustRegister(m.ready, m.requests, m.latency)
	return m
}

// Preserve the pre-migration dashboard dimensions, including unmatched routes.
func (m *metrics) record(r *http.Request, result httpsnoop.Metrics) string {
	method := r.Method
	switch method {
	case "GET", "POST", "PUT", "PATCH", "DELETE":
	default:
		method = "OTHER"
	}
	route := "other"
	switch strings.TrimSuffix(r.URL.Path, "/") {
	case "":
		route = "root"
	case "/health":
		route = "health"
	case "/health/ready":
		route = "health_ready"
	case "/api/v1/home":
		route = "home"
	case "/api/v1/monitor":
		route = "monitor"
	case "/metrics":
		route = "metrics"
	}
	outcome := "success"
	if result.Code >= 500 {
		outcome = "error"
	} else if result.Code >= 400 {
		outcome = "failure"
	}
	labels := []string{method, route, strconv.Itoa(result.Code/100) + "xx", outcome}
	m.requests.WithLabelValues(labels...).Inc()
	m.latency.WithLabelValues(labels...).Observe(result.Duration.Seconds())
	return route
}
