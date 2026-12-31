package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"reflect"
	"strings"
	"testing"
	"time"
)

func send(t *testing.T, h http.Handler, path, body string, status int) string {
	t.Helper()
	method := "GET"
	if body != "" {
		method = "POST"
	}
	req := httptest.NewRequest(method, path, strings.NewReader(body))
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-Correlation-ID", "sample")
	req.Header.Set("X-Request-ID", "bad id")
	w := httptest.NewRecorder()
	h.ServeHTTP(w, req)
	if w.Code != status || w.Header().Get("X-Request-ID") != "sample" {
		t.Fatalf("got %d %s", w.Code, w.Body.String())
	}
	return w.Body.String()
}
func fixture(t *testing.T, name string) string {
	b, err := os.ReadFile("../../../../contracts/openapi/examples/" + name + ".json")
	if err != nil {
		t.Fatal(err)
	}
	return strings.TrimSpace(string(b))
}
func TestProbes(t *testing.T) {
	h := New(nil)
	for path, f := range map[string]string{"/health": "health", "/health/ready": "ready"} {
		compare(t, send(t, h, path, "", 200), f)
	}
	down := false
	h = New(func(context.Context) error {
		if down {
			return errors.New("sensitive")
		}
		return nil
	})
	for _, state := range []bool{false, true, false} {
		down = state
		compare(t, send(t, h, "/health", "", 200), "health")
		if down {
			compare(t, send(t, h, "/health/ready", "", 503), "unavailable")
		} else if !strings.Contains(send(t, h, "/health/ready", "", 200), `"database":{"status":"ok"}`) {
			t.Fatal("missing check")
		}
	}
	send(t, h, "/private?q=123", "", 404)
	metrics := send(t, h, "/metrics", "", 200)
	for _, name := range []string{"http_requests_total", "http_request_duration_seconds", `readiness_status{service="backend",status="ready"} 1`, `http_requests_total{method="GET",outcome="error",route="health_ready",service="backend",status_class="5xx"} 1`} {
		if !strings.Contains(metrics, "cthutool_backend_"+name) {
			t.Fatal(name)
		}
	}
	if strings.Contains(metrics, "private") || strings.Contains(metrics, "sample") {
		t.Fatal("unsafe labels")
	}
}
func compare(t *testing.T, got, name string) {
	var actual, expected map[string]any
	if json.Unmarshal([]byte(got), &actual) != nil || json.Unmarshal([]byte(fixture(t, name)), &expected) != nil {
		t.Fatal(got)
	}
	if _, err := time.Parse(time.RFC3339, actual["timestamp"].(string)); err != nil {
		t.Fatal(err)
	}
	actual["timestamp"] = expected["timestamp"]
	if !reflect.DeepEqual(actual, expected) {
		t.Fatal(got)
	}
}

func TestEvents(t *testing.T) {
	var logs bytes.Buffer
	original := slog.Default()
	defer slog.SetDefault(original)
	slog.SetDefault(slog.New(slog.NewJSONHandler(&logs, nil)))
	h := New(nil)
	event := fixture(t, "event")
	for _, bad := range []string{"{", "null", "{}", "[]", event + "{}", strings.Replace(event, "error", "other", 1)} {
		if !strings.Contains(send(t, h, "/api/client-events", bad, 400), "CLIENT_EVENT_INVALID") {
			t.Fatal(bad)
		}
	}
	if !strings.Contains(send(t, h, "/api/client-events", event+strings.Repeat(" ", 16384), 413), "CLIENT_EVENT_PAYLOAD_TOO_LARGE") {
		t.Fatal("limit")
	}
	for range 120 {
		if !strings.Contains(send(t, h, "/api/client-events", event, 202), `"accepted":true`) {
			t.Fatal("event")
		}
	}
	if !strings.Contains(send(t, h, "/api/client-events", event, 429), "CLIENT_EVENT_RATE_LIMITED") {
		t.Fatal("rate")
	}
	send(t, h, "/api/client-events", strings.Replace(event, "cthutool.web", "cthutool.cli", 1), 202)
	if strings.Contains(logs.String(), "Route rendering") {
		t.Fatal("unredacted")
	}
}
func TestWindowReset(t *testing.T) {
	var limit limiter
	now := time.Now()
	for range 120 {
		if !limit.allow("client", now) {
			t.Fatal("rejected early")
		}
	}
	if limit.allow("client", now.Add(59*time.Second)) || !limit.allow("client", now.Add(time.Minute)) {
		t.Fatal("wrong window")
	}
}

func TestCorrelation(t *testing.T) {
	r := httptest.NewRequest("GET", "/", nil)
	if requestID(r) == "" {
		t.Fatal("no ID")
	}
	r.Header.Set("X-Request-ID", "chosen")
	r.Header.Set("X-Correlation-ID", "fallback")
	if requestID(r) != "chosen" {
		t.Fatal("request id precedence")
	}
}
