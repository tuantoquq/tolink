package jobs

import (
	"context"
	"log/slog"
	"time"

	"url-shorten/internal/services"
)

type CleanupJob struct {
	urlService *services.URLService
	interval   time.Duration
	stopCh     chan struct{}
}

func NewCleanupJob(urlService *services.URLService, interval time.Duration) *CleanupJob {
	if interval == 0 {
		interval = time.Hour // Default: run every hour
	}

	return &CleanupJob{
		urlService: urlService,
		interval:   interval,
		stopCh:     make(chan struct{}),
	}
}

// Start begins the cleanup job
func (j *CleanupJob) Start() {
	slog.Info("Starting cleanup job", "interval", j.interval)

	ticker := time.NewTicker(j.interval)
	defer ticker.Stop()

	// Run immediately on start
	j.runCleanup()

	for {
		select {
		case <-ticker.C:
			j.runCleanup()
		case <-j.stopCh:
			slog.Info("Cleanup job stopped")
			return
		}
	}
}

// Stop stops the cleanup job
func (j *CleanupJob) Stop() {
	close(j.stopCh)
}

// runCleanup performs the actual cleanup
func (j *CleanupJob) runCleanup() {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
	defer cancel()

	slog.Info("Running expired URL cleanup")

	count, err := j.urlService.CleanupExpiredURLs(ctx)
	if err != nil {
		slog.Error("Failed to cleanup expired URLs", "error", err)
		return
	}

	if count > 0 {
		slog.Info("Cleaned up expired URLs", "count", count)
	}
}

// StartAsync starts the cleanup job in a goroutine
func (j *CleanupJob) StartAsync() {
	go j.Start()
}
