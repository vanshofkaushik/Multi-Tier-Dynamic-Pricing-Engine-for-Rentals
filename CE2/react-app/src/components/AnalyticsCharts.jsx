import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

function useChartInstance(canvasRef, buildConfig, deps) {
  const chartRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    const ctx = canvas.getContext('2d');
    const config = buildConfig(ctx);
    if (config) {
      chartRef.current = new Chart(ctx, config);
    }

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function RevenueTrendChart({ timelineData = [] }) {
  const canvasRef = useRef(null);

  useChartInstance(
    canvasRef,
    (ctx) => {
      const labels = timelineData.map((d) => d.label);
      const dataPoints = timelineData.map((d) => d.revenue);

      const gradient = ctx.createLinearGradient(0, 0, 0, 300);
      gradient.addColorStop(0, 'rgba(22, 163, 74, 0.28)');
      gradient.addColorStop(1, 'rgba(22, 163, 74, 0.01)');

      return {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Confirmed Revenue (₹)',
              data: dataPoints,
              borderColor: '#16a34a',
              backgroundColor: gradient,
              borderWidth: 2.5,
              pointBackgroundColor: '#ffffff',
              pointBorderColor: '#15803d',
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              fill: true,
              tension: 0.35
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#17211b',
              titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: '700' },
              bodyFont: { family: 'Plus Jakarta Sans', size: 12 },
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (item) => ` Revenue: ₹${Number(item.raw || 0).toLocaleString('en-IN')}`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans', size: 11 }, color: '#64748b' }
            },
            y: {
              grid: { color: '#f1f5f9' },
              ticks: {
                font: { family: 'Plus Jakarta Sans', size: 11 },
                color: '#64748b',
                callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`
              },
              beginAtZero: true
            }
          }
        }
      };
    },
    [timelineData]
  );

  return <canvas ref={canvasRef} id="chart-revenue-trend" />;
}

export function BookingOverviewChart({ statusCounts = { confirmed: 0, pending: 0, rejected: 0 } }) {
  const canvasRef = useRef(null);

  useChartInstance(
    canvasRef,
    () => {
      const confirmed = statusCounts.confirmed || 0;
      const pending = statusCounts.pending || 0;
      const rejected = statusCounts.rejected || 0;
      const total = confirmed + pending + rejected;

      if (total === 0) {
        return {
          type: 'doughnut',
          data: {
            labels: ['No Bookings'],
            datasets: [{ data: [1], backgroundColor: ['#e2e8f0'], borderWidth: 0 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            cutout: '72%'
          }
        };
      }

      return {
        type: 'doughnut',
        data: {
          labels: ['Confirmed', 'Pending', 'Rejected'],
          datasets: [
            {
              data: [confirmed, pending, rejected],
              backgroundColor: ['#16a34a', '#f59e0b', '#ef4444'],
              borderColor: '#ffffff',
              borderWidth: 2,
              hoverOffset: 4
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                font: { family: 'Plus Jakarta Sans', size: 12, weight: '600' },
                color: '#17211b',
                padding: 14,
                usePointStyle: true,
                pointStyle: 'circle'
              }
            },
            tooltip: {
              backgroundColor: '#17211b',
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (item) => {
                  const count = item.raw;
                  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                  return ` ${item.label}: ${count} (${pct}%)`;
                }
              }
            }
          },
          cutout: '68%'
        }
      };
    },
    [statusCounts.confirmed, statusCounts.pending, statusCounts.rejected]
  );

  return <canvas ref={canvasRef} id="chart-booking-overview" />;
}

export function OccupancyChart({ propertyOccupancies = [] }) {
  const canvasRef = useRef(null);

  useChartInstance(
    canvasRef,
    () => {
      const labels = propertyOccupancies.map((p) =>
        p.name.length > 18 ? `${p.name.substring(0, 16)}...` : p.name
      );
      const dataPoints = propertyOccupancies.map((p) => p.occupancy);
      const backgroundColors = dataPoints.map((val) => {
        if (val >= 60) return '#16a34a';
        if (val >= 30) return '#f59e0b';
        return '#94a3b8';
      });

      return {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Occupancy Rate (%)',
              data: dataPoints,
              backgroundColor: backgroundColors,
              borderRadius: 6,
              maxBarThickness: 38
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#17211b',
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (item) => ` Occupancy: ${item.raw}%`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans', size: 11 }, color: '#64748b' }
            },
            y: {
              grid: { color: '#f1f5f9' },
              ticks: {
                font: { family: 'Plus Jakarta Sans', size: 11 },
                color: '#64748b',
                callback: (val) => `${val}%`
              },
              beginAtZero: true,
              max: 100
            }
          }
        }
      };
    },
    [propertyOccupancies]
  );

  return <canvas ref={canvasRef} id="chart-occupancy-bars" />;
}

export function RevenueByPropertyChart({ propertyRevenues = [] }) {
  const canvasRef = useRef(null);

  useChartInstance(
    canvasRef,
    () => {
      const labels = propertyRevenues.map((p) =>
        p.name.length > 18 ? `${p.name.substring(0, 16)}...` : p.name
      );
      const dataPoints = propertyRevenues.map((p) => p.revenue);

      return {
        type: 'bar',
        data: {
          labels,
          datasets: [
            {
              label: 'Confirmed Revenue (₹)',
              data: dataPoints,
              backgroundColor: '#15803d',
              borderRadius: 6,
              maxBarThickness: 38
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#17211b',
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (item) => ` Revenue: ₹${Number(item.raw || 0).toLocaleString('en-IN')}`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans', size: 11 }, color: '#64748b' }
            },
            y: {
              grid: { color: '#f1f5f9' },
              ticks: {
                font: { family: 'Plus Jakarta Sans', size: 11 },
                color: '#64748b',
                callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`
              },
              beginAtZero: true
            }
          }
        }
      };
    },
    [propertyRevenues]
  );

  return <canvas ref={canvasRef} id="chart-revenue-property" />;
}

export function PriceTrendChart({ priceTimeline = [] }) {
  const canvasRef = useRef(null);

  useChartInstance(
    canvasRef,
    () => {
      const labels = priceTimeline.map((p) => p.dateStr);
      const dataPoints = priceTimeline.map((p) => p.price);

      return {
        type: 'line',
        data: {
          labels,
          datasets: [
            {
              label: 'Approved Nightly Rate (₹)',
              data: dataPoints,
              borderColor: '#15803d',
              backgroundColor: 'rgba(21, 128, 61, 0.08)',
              borderWidth: 2.5,
              stepped: 'before',
              pointBackgroundColor: '#16a34a',
              pointBorderColor: '#ffffff',
              pointBorderWidth: 2,
              pointRadius: 5,
              pointHoverRadius: 7,
              fill: true
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: '#17211b',
              padding: 10,
              cornerRadius: 8,
              callbacks: {
                label: (item) =>
                  ` Approved Rate: ₹${Number(item.raw || 0).toLocaleString('en-IN')}/night`
              }
            }
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { font: { family: 'Plus Jakarta Sans', size: 11 }, color: '#64748b' }
            },
            y: {
              grid: { color: '#f1f5f9' },
              ticks: {
                font: { family: 'Plus Jakarta Sans', size: 11 },
                color: '#64748b',
                callback: (val) => `₹${Number(val).toLocaleString('en-IN')}`
              },
              beginAtZero: false
            }
          }
        }
      };
    },
    [priceTimeline]
  );

  return <canvas ref={canvasRef} id="chart-price-trend" />;
}

