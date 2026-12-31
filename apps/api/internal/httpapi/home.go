package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/url"
	"os"
	"slices"
	"sync"
	"time"
)

type serviceConfig struct{ Group, Name, Href, Monitor string }
type hostConfig struct{ Name, Prometheus, Instance, Node string }
type homeConfig struct {
	Services []serviceConfig
	Hosts    []hostConfig
}

type homepage struct {
	mu     sync.RWMutex
	links  []ServiceLink
	hosts  []string
	series map[string]*series
}

func validURL(raw string) bool {
	u, err := url.Parse(raw)
	return err == nil && (u.Scheme == "https" || u.Scheme == "http") && u.Hostname() != "" && u.User == nil
}

func (cfg homeConfig) prepare(local bool) (*homepage, error) {
	h := &homepage{series: make(map[string]*series)}
	seen := make(map[[2]string]bool)
	for _, v := range cfg.Services {
		key := [2]string{v.Group, v.Name}
		if v.Group == "" || v.Name == "" || seen[key] || !validURL(v.Href) || (v.Monitor != "" && !validURL(v.Monitor)) {
			return nil, errors.New("invalid or duplicate homepage service")
		}
		seen[key] = true
		link := ServiceLink{Group: v.Group, Name: v.Name, Href: v.Href, State: Unchecked}
		if v.Monitor != "" {
			link.State = Pending
		}
		h.links = append(h.links, link)
	}
	for _, host := range cfg.Hosts {
		if !validID.MatchString(host.Name) || host.Name == "LOCAL" || slices.Contains(h.hosts, host.Name) || !validURL(host.Prometheus) || host.Instance == "" {
			return nil, errors.New("invalid or duplicate monitoring host")
		}
		h.hosts = append(h.hosts, host.Name)
	}
	if local {
		h.hosts = append(h.hosts, "LOCAL")
	}
	for _, name := range h.hosts {
		h.series[name] = &series{}
	}
	return h, nil
}

// Only the operator's file selects outbound targets. Browser requests read snapshots.
func NewHomepage(ctx context.Context, check func(context.Context) error, file string, local bool) (http.Handler, error) {
	var cfg homeConfig
	if file != "" {
		b, err := os.ReadFile(file)
		if err != nil || json.Unmarshal(b, &cfg) != nil {
			return nil, errors.New("cannot read homepage configuration")
		}
	}
	h, err := cfg.prepare(local)
	if err != nil {
		return nil, err
	}
	if len(cfg.Services) > 0 {
		go repeat(ctx, 30*time.Second, func() { h.probe(ctx, cfg.Services) })
	}
	if local {
		var counters ioCounters
		go repeat(ctx, 5*time.Second, func() { h.record("LOCAL", counters.local(ctx)) })
	}
	for _, host := range cfg.Hosts {
		go repeat(ctx, 15*time.Second, func() { h.record(host.Name, host.remote(ctx)) })
	}
	return newHandler(check, h), nil
}

func repeat(ctx context.Context, interval time.Duration, run func()) {
	ticker := time.NewTicker(interval)
	defer ticker.Stop()
	for ctx.Err() == nil {
		run()
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}

var client = &http.Client{Timeout: 3 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}

func (h *homepage) probe(ctx context.Context, services []serviceConfig) {
	slots := make(chan struct{}, 6)
	var wg sync.WaitGroup
	for i, v := range services {
		if v.Monitor == "" {
			continue
		}
		slots <- struct{}{}
		wg.Go(func() {
			defer func() { <-slots }()
			req, err := http.NewRequestWithContext(ctx, http.MethodGet, v.Monitor, nil)
			if err != nil {
				return
			}
			start := time.Now()
			res, err := client.Do(req)
			state := Unreachable
			var ms *int
			if err == nil {
				res.Body.Close()
				if res.StatusCode < 400 || res.StatusCode == 401 || res.StatusCode == 403 {
					state = Reachable
					ms = new(int(time.Since(start).Milliseconds()))
				}
			}
			h.mu.Lock()
			h.links[i].State = state
			h.links[i].LatencyMs = ms
			h.mu.Unlock()
		})
	}
	wg.Wait()
}

func (s *server) Home(ctx context.Context, _ HomeRequestObject) (HomeResponseObject, error) {
	s.home.mu.RLock()
	defer s.home.mu.RUnlock()
	return Home200JSONResponse{Body: append([]ServiceLink{}, s.home.links...), Headers: Home200ResponseHeaders{XRequestID: ctx.Value(requestKey{}).(requestInfo).id}}, nil
}
