package httpapi

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"slices"
	"strconv"
	"strings"
	"time"
)

// Combine the fixed expressions into one instant query per host. Both selectors
// come from operator configuration and are quoted as PromQL string literals.
func (host hostConfig) query() string {
	i := fmt.Sprintf("instance=%q", host.Instance)
	var parts []string
	add := func(key, expr string) {
		parts = append(parts, fmt.Sprintf("label_replace(%s, %q, %q, %q, %q)", expr, "measurement", key, "", "^$"))
	}
	add("core", `100 * (1 - avg by(cpu) (rate(node_cpu_seconds_total{`+i+`,mode="idle"}[2m])))`)
	add("mem", "max(node_memory_MemTotal_bytes{"+i+"})")
	add("available", "max(node_memory_MemAvailable_bytes{"+i+"})")
	fs := i + `,mountpoint="/",fstype!~"tmpfs|overlay"`
	add("disk", "max(node_filesystem_size_bytes{"+fs+"})")
	add("free", "max(node_filesystem_avail_bytes{"+fs+"})")
	add("read", "sum(rate(node_disk_read_bytes_total{"+i+"}[2m]))")
	add("write", "sum(rate(node_disk_written_bytes_total{"+i+"}[2m]))")
	for _, pair := range [][2]string{{"rx", "receive"}, {"tx", "transmit"}} {
		add(pair[0], `sum(rate(node_network_`+pair[1]+`_bytes_total{`+i+`,device!~"lo|veth.*|cni.*|flannel.*"}[2m]))`)
	}
	if host.Node != "" {
		pod := fmt.Sprintf(`node=%q,container!="",container!="POD",pod!=""`, host.Node)
		add("podCPU", "topk(10, sum by(namespace,pod) (rate(container_cpu_usage_seconds_total{"+pod+"}[2m])) * 1000)")
		add("podMem", "topk(10, sum by(namespace,pod) (container_memory_working_set_bytes{"+pod+"}))")
	}
	return "(" + strings.Join(parts, " or ") + ") and on() (up{" + i + "} == 1)"
}

type promSample struct {
	Metric struct{ Measurement, Cpu, Pod, Namespace string }
	Value  []json.RawMessage
}

func (host hostConfig) remote(ctx context.Context) reading {
	empty := reading{Sample: Sample{Time: time.Now().Unix()}}
	target := strings.TrimRight(host.Prometheus, "/") + "/api/v1/query?query=" + url.QueryEscape(host.query())
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, target, nil)
	if err != nil {
		return empty
	}
	res, err := client.Do(req)
	if err != nil {
		return empty
	}
	defer res.Body.Close()
	var payload struct {
		Status string
		Data   struct{ Result []promSample }
	}
	if res.StatusCode != 200 || json.NewDecoder(io.LimitReader(res.Body, 2<<20)).Decode(&payload) != nil || payload.Status != "success" {
		return empty
	}
	r := empty
	fields := map[string]*float64{}
	pods := map[[2]string]int{}
	cores := map[int]float64{}
	for _, sample := range payload.Data.Result {
		var raw string
		if len(sample.Value) != 2 || json.Unmarshal(sample.Value[1], &raw) != nil {
			continue
		}
		value, err := strconv.ParseFloat(raw, 64)
		if err != nil || math.IsNaN(value) || math.IsInf(value, 0) || value < 0 {
			continue
		}
		m := sample.Metric
		switch m.Measurement {
		case "core":
			if index, err := strconv.Atoi(m.Cpu); err == nil && index >= 0 {
				cores[index] = min(value, 100)
			}
		case "podCPU", "podMem":
			key := [2]string{m.Namespace, m.Pod}
			index, ok := pods[key]
			if !ok {
				index = len(r.pods)
				pods[key] = index
				r.pods = append(r.pods, PodUsage{Name: m.Pod, Namespace: m.Namespace})
			}
			if m.Measurement == "podCPU" {
				r.pods[index].MilliCores = &value
			} else {
				r.pods[index].MemoryBytes = &value
			}
		default:
			fields[m.Measurement] = &value
		}
	}
	var indices []int
	for index := range cores {
		indices = append(indices, index)
	}
	slices.Sort(indices)
	for _, index := range indices {
		r.cores = append(r.cores, cores[index])
	}
	if len(r.cores) > 0 {
		r.Cpu = new(mean(r.cores))
	}
	r.MemoryTotal, r.DiskTotal = fields["mem"], fields["disk"]
	if a := fields["available"]; a != nil && r.MemoryTotal != nil {
		r.MemoryUsed = new(*r.MemoryTotal - *a)
	}
	if a := fields["free"]; a != nil && r.DiskTotal != nil {
		r.DiskUsed = new(*r.DiskTotal - *a)
	}
	r.Rx, r.Tx, r.Read, r.Write = fields["rx"], fields["tx"], fields["read"], fields["write"]
	return r
}
