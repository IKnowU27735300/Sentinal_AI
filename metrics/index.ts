import { Request, Response } from 'express';

// Prometheus Remote Write format types
interface PrometheusRemoteWriteRequest {
  timeseries: Array<{
    labels: Array<{ name: string; value: string }>;
    samples: Array<{ value: number; timestamp: number }>;
    exemplars?: any[];
  }>;
}

interface OtlpMetricsRequest {
  resourceMetrics: Array<{
    resource: {
      attributes: Array<{ key: string; value: { stringValue?: string; intValue?: string; doubleValue?: number } }>;
    };
    scopeMetrics: Array<{
      scope: { name: string; version?: string };
      metrics: Array<{
        name: string;
        description?: string;
        unit?: string;
        gauge?: { dataPoints: Array<{ attributes: Array<{ key: string; value: any }>; startTimeUnixNano: string; timeUnixNano: string; asInt?: string; asDouble?: number }> };
        sum?: { dataPoints: Array<{ attributes: Array<{ key: string; value: any }>; startTimeUnixNano: string; timeUnixNano: string; asInt?: string; asDouble?: number }>; isMonotonic?: boolean };
        histogram?: { dataPoints: Array<{ attributes: Array<{ key: string; value: any }>; startTimeUnixNano: string; timeUnixNano: string; count: string; sum: number; bucketCounts: string[]; explicitBounds: number[] }> };
      }>;
    }>;
  }>;
}

// In-memory metrics buffer (in production, use Redis or write directly to TSDB)
const metricsBuffer: Array<{
  timestamp: number;
  metricName: string;
  value: number;
  labels: Record<string, string>;
  type: 'gauge' | 'counter' | 'histogram';
}> = [];

const MAX_BUFFER_SIZE = 10000;

export function handlePrometheusRemoteWrite(req: Request, res: Response) {
  try {
    const body = req.body as PrometheusRemoteWriteRequest;
    
    if (!body.timeseries || !Array.isArray(body.timeseries)) {
      return res.status(400).json({ error: 'Invalid Prometheus remote write format' });
    }

    let ingested = 0;
    for (const ts of body.timeseries) {
      const labels: Record<string, string> = {};
      for (const label of ts.labels) {
        labels[label.name] = label.value;
      }

      for (const sample of ts.samples) {
        if (metricsBuffer.length >= MAX_BUFFER_SIZE) {
          metricsBuffer.shift(); // Remove oldest
        }
        
        metricsBuffer.push({
          timestamp: sample.timestamp,
          metricName: labels['__name__'] || 'unknown',
          value: sample.value,
          labels,
          type: 'gauge', // Simplified
        });
        ingested++;
      }
    }

    console.log(`[Metrics] Ingested ${ingested} samples from Prometheus remote write`);
    res.status(204).send();
  } catch (error) {
    console.error('[Metrics] Prometheus remote write error:', error);
    res.status(500).json({ error: 'Failed to process metrics' });
  }
}

export function handleOtlpMetrics(req: Request, res: Response) {
  try {
    const body = req.body as OtlpMetricsRequest;
    
    if (!body.resourceMetrics || !Array.isArray(body.resourceMetrics)) {
      return res.status(400).json({ error: 'Invalid OTLP metrics format' });
    }

    let ingested = 0;
    for (const rm of body.resourceMetrics) {
      const resourceAttrs: Record<string, string> = {};
      if (rm.resource?.attributes) {
        for (const attr of rm.resource.attributes) {
          resourceAttrs[attr.key] = attr.value.stringValue || attr.value.intValue || String(attr.value.doubleValue || '');
        }
      }

      for (const sm of rm.scopeMetrics || []) {
        for (const metric of sm.metrics || []) {
          const metricName = metric.name;
          
          // Handle gauge
          if (metric.gauge?.dataPoints) {
            for (const dp of metric.gauge.dataPoints) {
              const labels = { ...resourceAttrs };
              if (dp.attributes) {
                for (const attr of dp.attributes) {
                  labels[attr.key] = String(attr.value);
                }
              }
              
              const value = dp.asDouble !== undefined ? dp.asDouble : parseInt(dp.asInt || '0', 10);
              const timestamp = parseInt(dp.timeUnixNano, 10) / 1e6;
              
              if (metricsBuffer.length >= MAX_BUFFER_SIZE) metricsBuffer.shift();
              metricsBuffer.push({ timestamp, metricName, value, labels, type: 'gauge' });
              ingested++;
            }
          }
          
          // Handle sum (counter)
          if (metric.sum?.dataPoints) {
            for (const dp of metric.sum.dataPoints) {
              const labels = { ...resourceAttrs };
              if (dp.attributes) {
                for (const attr of dp.attributes) {
                  labels[attr.key] = String(attr.value);
                }
              }
              
              const value = dp.asDouble !== undefined ? dp.asDouble : parseInt(dp.asInt || '0', 10);
              const timestamp = parseInt(dp.timeUnixNano, 10) / 1e6;
              
              if (metricsBuffer.length >= MAX_BUFFER_SIZE) metricsBuffer.shift();
              metricsBuffer.push({ timestamp, metricName, value, labels, type: 'counter' });
              ingested++;
            }
          }
        }
      }
    }

    console.log(`[Metrics] Ingested ${ingested} samples from OTLP`);
    res.status(200).json({ partialSuccess: {} });
  } catch (error) {
    console.error('[Metrics] OTLP metrics error:', error);
    res.status(500).json({ error: 'Failed to process OTLP metrics' });
  }
}

// Get metrics for querying (used by telemetry endpoint)
export function getBufferedMetrics(since?: number): typeof metricsBuffer {
  if (!since) return metricsBuffer;
  return metricsBuffer.filter(m => m.timestamp > since);
}

// Clear old metrics
export function clearOldMetrics(olderThan: number) {
  const idx = metricsBuffer.findIndex(m => m.timestamp > olderThan);
  if (idx > 0) {
    metricsBuffer.splice(0, idx);
  }
}

// Health check endpoint for metrics receiver
export function metricsHealthCheck(req: Request, res: Response) {
  res.json({ 
    status: 'healthy', 
    bufferSize: metricsBuffer.length,
    maxBufferSize: MAX_BUFFER_SIZE,
  });
}