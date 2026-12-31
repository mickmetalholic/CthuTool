package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync/atomic"
	"testing"
	"time"
)

func TestConfiguration(t *testing.T) {
	ctx := t.Context()
	if _, err := NewHomepage(ctx, nil, filepath.Join(t.TempDir(), "missing"), false); err == nil {
		t.Fatal("missing config")
	}
	good := serviceConfig{Group: "AI", Name: "Model", Href: "https://example.invalid"}
	for _, c := range []homeConfig{
		{Services: []serviceConfig{good, good}},
		{Services: []serviceConfig{{Group: "a", Name: "a", Href: "javascript:alert(1)"}}},
		{Services: []serviceConfig{{Group: "a", Name: "a", Href: good.Href, Monitor: "http://me:secret@host"}}},
		{Hosts: []hostConfig{{Name: "LOCAL"}}},
	} {
		if _, err := c.prepare(false); err == nil {
			t.Error("unsafe settings accepted")
		}
	}
	h, err := NewHomepage(ctx, nil, "", false)
	if err != nil {
		t.Fatal(err)
	}
	if strings.TrimSpace(send(t, h, "/api/v1/home", "", 200)) != "[]" {
		t.Error("expected empty list")
	}
	send(t, h, "/api/v1/monitor", "", 200)
}

func TestChecks(t *testing.T) {
	var followed atomic.Bool
	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/redirect":
			http.Redirect(w, r, "/secret", 302)
		case "/secret":
			followed.Store(true)
		case "/auth":
			w.WriteHeader(401)
		case "/bad":
			w.WriteHeader(503)
		}
	}))
	defer upstream.Close()
	cfg := homeConfig{}
	for _, path := range []string{"/redirect", "/auth", "/bad", ""} {
		link := serviceConfig{Name: "Test" + path, Group: "Media", Href: "https://public.invalid"}
		if path != "" {
			link.Monitor = upstream.URL + path
		}
		cfg.Services = append(cfg.Services, link)
	}
	h, err := cfg.prepare(false)
	if err != nil {
		t.Fatal(err)
	}
	if h.links[0].State != Pending {
		t.Fatal("expected pending")
	}
	h.probe(t.Context(), cfg.Services)
	for i, want := range []ServiceLinkState{Reachable, Reachable, Unreachable, Unchecked} {
		if h.links[i].State != want || (h.links[i].LatencyMs != nil) != (want == Reachable) {
			t.Errorf("unexpected probe %+v", h.links[i])
		}
	}
	body := send(t, newHandler(nil, h), "/api/v1/home", "", 200)
	if followed.Load() || strings.Contains(body, upstream.URL) {
		t.Fatal("followed redirect or exposed a probe URL")
	}
	upstream.Close()
	h.probe(t.Context(), cfg.Services)
	if h.links[0].State != Unreachable || h.links[0].LatencyMs != nil {
		t.Fatal("stale success")
	}
}

func TestRemoteAndHistory(t *testing.T) {
	prom := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		q := r.URL.Query().Get("query")
		if r.URL.Path != "/api/v1/query" || !strings.Contains(q, "node_cpu_seconds_total") || !strings.Contains(q, `node="nas"`) || !strings.Contains(q, `instance="test:9100"`) {
			t.Error("wrong query")
		}
		fmt.Fprint(w, `{"status":"success","data":{"result":[
 {"metric":{"measurement":"core","cpu":"1"},"value":[1,"32"]},
 {"metric":{"measurement":"core","cpu":"0"},"value":[1,"8"]},
 {"metric":{"measurement":"mem"},"value":[1,"60"]},
 {"metric":{"measurement":"available"},"value":[1,"20"]},
 {"metric":{"measurement":"disk"},"value":[1,"120"]},
 {"metric":{"measurement":"free"},"value":[1,"100"]},
 {"metric":{"measurement":"write"},"value":[1,"NaN"]},
 {"metric":{"measurement":"rx"},"value":[]},
 {"metric":{"measurement":"podCPU","namespace":"n","pod":"a"},"value":[1,"200"]},
 {"metric":{"measurement":"podMem","namespace":"n","pod":"a"},"value":[1,"2048"]}
 ]}}`)
	}))
	defer prom.Close()
	host := hostConfig{Name: "NAS", Prometheus: prom.URL, Instance: "test:9100", Node: "nas"}
	cfg := homeConfig{Hosts: []hostConfig{host}}
	h, err := cfg.prepare(true)
	if err != nil {
		t.Fatal(err)
	}
	r := host.remote(t.Context())
	if r.Cpu == nil || *r.Cpu != 20 || r.cores[0] != 8 || *r.MemoryUsed != 40 || *r.DiskUsed != 20 || r.Write != nil || len(r.pods) != 1 || *r.pods[0].MilliCores != 200 || *r.pods[0].MemoryBytes != 2048 {
		t.Fatalf("bad reading %+v", r)
	}
	now := time.Now().Unix()
	for n := 5800; n >= 0; n-- {
		r.Time = now - int64(n)*15
		h.record("NAS", r)
	}
	if len(h.series["NAS"].samples) != 5760 {
		t.Fatal("unbounded history")
	}
	handler := newHandler(nil, h)
	for _, q := range []string{"?host=invalid", "?minutes=6", "?minutes=bad"} {
		send(t, handler, "/api/v1/monitor"+q, "", 400)
	}
	read := func(query string) ResourceReport {
		var report ResourceReport
		if err := json.Unmarshal([]byte(send(t, handler, "/api/v1/monitor"+query, "", 200)), &report); err != nil {
			t.Fatal(err)
		}
		return report
	}
	if v := read(""); v.Host != "NAS" || len(v.Hosts) != 2 || len(v.History) != 0 || len(v.Cores) != 0 || *v.Current.Cpu != 20 {
		t.Fatal("wrong summary")
	}
	if v := read("?host=LOCAL"); v.Host != "LOCAL" || v.Current != nil {
		t.Fatal("cross-host leakage")
	}
	for _, m := range []string{"5", "15", "60", "1440"} {
		v := read("?host=NAS&minutes=" + m)
		if len(v.History) < 20 || len(v.History) > 181 || len(v.Pods) != 1 || len(*v.Pods[0].History) != len(v.History) || v.History[len(v.History)-1].Time != now {
			t.Fatal("bad time window " + m)
		}
	}
	h.record("LOCAL", reading{Sample: Sample{Time: now - 60}})
	if v := read("?host=LOCAL&minutes=5"); v.Current != nil || len(v.History) != 1 {
		t.Error("stale current")
	}
	prom.Close()
	if host.remote(t.Context()).Cpu != nil {
		t.Error("stale remote")
	}
}
func TestLocal(t *testing.T) {
	if rate(2, 1, 2) != nil || *rate(1, 5, 2) != 2 {
		t.Fatal("bad counter reset")
	}
	var prev ioCounters
	first := prev.local(t.Context())
	if first.Rx != nil || first.Read != nil || first.Time == 0 {
		t.Fatal("rate without baseline")
	}
	next := prev.local(t.Context())
	if next.MemoryTotal == nil || *next.MemoryTotal <= 0 {
		t.Fatal("missing memory")
	}
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	path := filepath.Join(t.TempDir(), "config.json")
	if err := os.WriteFile(path, []byte(`{"services":[{"group":"AI","name":"AI","href":"https://example.invalid"}]}`), 0600); err != nil {
		t.Fatal(err)
	}
	h, err := NewHomepage(ctx, nil, path, true)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(send(t, h, "/api/v1/monitor", "", 200), "LOCAL") {
		t.Fatal("no local host")
	}
	cancel()
}
