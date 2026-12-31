package httpapi

import (
	"context"
	"time"
)

type reading struct {
	Sample
	cores []float64
	pods  []PodUsage
}

type observation struct {
	Sample
	pods []PodUsage
}
type series struct {
	latest  reading
	samples []observation
	next    int
}

func (h *homepage) record(name string, r reading) {
	h.mu.Lock()
	defer h.mu.Unlock()
	s := h.series[name]
	s.latest = r
	point := observation{r.Sample, r.pods}
	capacity := 24 * 60 * 4
	if name == "LOCAL" {
		capacity *= 3
	}
	if len(s.samples) < capacity {
		s.samples = append(s.samples, point)
		return
	}
	s.samples[s.next] = point
	s.next = (s.next + 1) % capacity
}

func (s *series) history(end int64, minutes int, pods []PodUsage) []Sample {
	start := end - int64(minutes)*60
	step := max(1, (end-start)/180)
	selected := make([]observation, 0, 181)
	for i := range s.samples {
		point := s.samples[(i+s.next)%len(s.samples)]
		if point.Time < start {
			continue
		}
		// Retain the last observation in each display bucket, leaving gaps intact.
		last := len(selected) - 1
		if last >= 0 && (point.Time-start)/step == (selected[last].Time-start)/step {
			selected[last] = point
		} else {
			selected = append(selected, point)
		}
	}
	out := make([]Sample, len(selected))
	index := map[[2]string]int{}
	for i, p := range pods {
		index[[2]string{p.Namespace, p.Name}] = i
	}
	trends := make([][]PodSample, len(pods))
	for i, row := range selected {
		out[i] = row.Sample
		for _, p := range row.pods {
			if j, ok := index[[2]string{p.Namespace, p.Name}]; ok {
				trends[j] = append(trends[j], PodSample{Time: row.Time, MilliCores: p.MilliCores, MemoryBytes: p.MemoryBytes})
			}
		}
	}
	for i := range pods {
		if len(trends[i]) > 0 {
			pods[i].History = &trends[i]
		}
	}
	return out
}

func (s *server) Monitor(ctx context.Context, req MonitorRequestObject) (MonitorResponseObject, error) {
	h := s.home
	h.mu.RLock()
	defer h.mu.RUnlock()
	p := req.Params
	if p.Minutes != nil && !p.Minutes.Valid() {
		return Monitor400Response{}, nil
	}
	report := ResourceReport{Hosts: append([]string{}, h.hosts...), History: []Sample{}, Cores: []float64{}, Pods: []PodUsage{}}
	if p.Host != nil && *p.Host != "" {
		if h.series[*p.Host] == nil {
			return Monitor400Response{}, nil
		}
		report.Host = *p.Host
	} else if len(h.hosts) > 0 {
		report.Host = h.hosts[0]
	}
	if data := h.series[report.Host]; data != nil {
		now := time.Now().Unix()
		latest := data.latest
		if latest.Time > now-45 {
			report.Current = &latest.Sample
			if p.Minutes != nil {
				report.Cores = append(report.Cores, latest.cores...)
				report.Pods = append(report.Pods, latest.pods...)
			}
		}
		if p.Minutes != nil {
			report.History = data.history(now, int(*p.Minutes), report.Pods)
		}
	}
	return Monitor200JSONResponse{Body: report, Headers: Monitor200ResponseHeaders{XRequestID: ctx.Value(requestKey{}).(requestInfo).id}}, nil
}
