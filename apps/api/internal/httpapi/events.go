package httpapi

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"log/slog"
	"mime"
	"net"
	"net/http"
	"strings"
	"sync"
	"time"
)

func eventError(id string, code EventErrorCode) EventError {
	return EventError{Code: code, RequestId: id, Timestamp: time.Now().UTC(), Message: "Diagnostic event rejected"}
}
func reject(w http.ResponseWriter, r *http.Request, status int, code EventErrorCode) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(eventError(r.Context().Value(requestKey{}).(requestInfo).id, code))
}

// Bound the entire payload before decoding, including trailing bytes.
func limitBody(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Method == "POST" {
			const maxSize = 16 << 10
			data, err := io.ReadAll(io.LimitReader(r.Body, maxSize+1))
			if len(data) > maxSize {
				reject(w, r, 413, CLIENTEVENTPAYLOADTOOLARGE)
				return
			}
			media, _, _ := mime.ParseMediaType(r.Header.Get("Content-Type"))
			if err != nil || media != "application/json" || !json.Valid(data) {
				reject(w, r, 400, CLIENTEVENTINVALID)
				return
			}
			r.Body = io.NopCloser(bytes.NewReader(data))
		}
		next.ServeHTTP(w, r)
	})
}

type window struct {
	until time.Time
	count int
}
type limiter struct {
	mu      sync.Mutex
	entries map[string]window
	sweep   time.Time
}

func (l *limiter) allow(key string, now time.Time) bool {
	l.mu.Lock()
	defer l.mu.Unlock()
	if l.entries == nil {
		l.entries = make(map[string]window)
	}
	if !now.Before(l.sweep) {
		for k, v := range l.entries {
			if !now.Before(v.until) {
				delete(l.entries, k)
			}
		}
		l.sweep = now.Add(time.Minute)
	}
	v := l.entries[key]
	if !now.Before(v.until) {
		v = window{until: now.Add(time.Minute)}
	}
	if v.count >= 120 {
		return false
	}
	v.count++
	l.entries[key] = v
	return true
}

func (s *server) AcceptEvent(ctx context.Context, req AcceptEventRequestObject) (AcceptEventResponseObject, error) {
	info := ctx.Value(requestKey{}).(requestInfo)
	e := req.Body
	if e == nil || !e.Source.Valid() || !e.Level.Valid() || strings.TrimSpace(e.Event) == "" || strings.TrimSpace(e.Message) == "" {
		return AcceptEvent400JSONResponse{EventErrorJSONResponse{Body: eventError(info.id, CLIENTEVENTINVALID), Headers: EventErrorResponseHeaders{XRequestID: info.id}}}, nil
	}
	host, _, err := net.SplitHostPort(info.addr)
	if err != nil {
		host = info.addr
	}
	if !s.limits.allow(host+"/"+string(e.Source), time.Now()) {
		return AcceptEvent429JSONResponse{Body: eventError(info.id, CLIENTEVENTRATELIMITED), Headers: AcceptEvent429ResponseHeaders{XRequestID: info.id}}, nil
	}
	// Never log arbitrary messages, URLs, or client-supplied metadata.
	slog.Info("client event", "request_id", info.id, "source", e.Source, "severity", e.Level)
	var res AcceptEvent202JSONResponse
	res.Body.Accepted = true
	res.Body.RequestId = info.id
	res.Headers.XRequestID = info.id
	return res, nil
}
