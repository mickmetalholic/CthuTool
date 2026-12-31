package httpapi

import (
	"context"
	"os"
	"path/filepath"
	"time"

	"github.com/shirou/gopsutil/v4/cpu"
	"github.com/shirou/gopsutil/v4/disk"
	"github.com/shirou/gopsutil/v4/mem"
	"github.com/shirou/gopsutil/v4/net"
)

type ioCounters struct {
	at                  time.Time
	rx, tx, read, write uint64
	network, storage    bool
}

func rate(before, after uint64, seconds float64) *float64 {
	if after < before || seconds <= 0 {
		return nil
	}
	return new(float64(after-before) / seconds)
}

func (prev *ioCounters) local(ctx context.Context) reading {
	now := ioCounters{at: time.Now()}
	r := reading{Sample: Sample{Time: now.at.Unix()}}
	elapsed := now.at.Sub(prev.at).Seconds()
	if cores, err := cpu.PercentWithContext(ctx, 0, true); err == nil && len(cores) > 0 && !prev.at.IsZero() {
		r.cores = cores
		r.Cpu = new(mean(cores))
	}
	if m, err := mem.VirtualMemoryWithContext(ctx); err == nil {
		r.MemoryTotal = new(float64(m.Total))
		r.MemoryUsed = new(float64(m.Total - m.Available))
	}
	if cwd, err := os.Getwd(); err == nil {
		if d, err := disk.UsageWithContext(ctx, filepath.VolumeName(cwd)+string(os.PathSeparator)); err == nil {
			r.DiskTotal = new(float64(d.Total))
			r.DiskUsed = new(float64(d.Used))
		}
	}
	if n, err := net.IOCountersWithContext(ctx, false); err == nil && len(n) > 0 {
		now.rx, now.tx, now.network = n[0].BytesRecv, n[0].BytesSent, true
		if prev.network {
			r.Rx = rate(prev.rx, now.rx, elapsed)
			r.Tx = rate(prev.tx, now.tx, elapsed)
		}
	}
	if drives, err := disk.IOCountersWithContext(ctx); err == nil && len(drives) > 0 {
		now.storage = true
		for _, d := range drives {
			now.read += d.ReadBytes
			now.write += d.WriteBytes
		}
		if prev.storage {
			r.Read = rate(prev.read, now.read, elapsed)
			r.Write = rate(prev.write, now.write, elapsed)
		}
	}
	*prev = now
	return r
}

func mean(values []float64) float64 {
	var sum float64
	for _, value := range values {
		sum += value
	}
	return sum / float64(len(values))
}
