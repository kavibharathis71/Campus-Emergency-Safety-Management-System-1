import { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';

interface DoughnutProps {
  labels: string[];
  data: number[];
  colors?: string[];
  ariaLabel: string;
}

const DEFAULT_PALETTE = [
  '#DC2626',
  '#EA580C',
  '#0F172A',
  '#1D4ED8',
  '#D97706',
  '#0D9488',
  '#475569',
  '#9333EA',
  '#64748B',
];

export function CategoryDoughnutChart({
  labels,
  data,
  colors = DEFAULT_PALETTE,
  ariaLabel,
}: DoughnutProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const chart = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data,
            backgroundColor: colors.slice(0, labels.length),
            borderColor: '#FFFFFF',
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              boxWidth: 12,
              padding: 12,
              color: '#334155',
              font: { family: 'DM Sans, sans-serif', size: 12 },
            },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [labels, data, colors]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
}

interface MonthlyTrendProps {
  months: string[];
  reported: number[];
  resolved: number[];
}

export function MonthlyTrendChart({ months, reported, resolved }: MonthlyTrendProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: months,
        datasets: [
          {
            label: 'Reported Incidents',
            data: reported,
            backgroundColor: '#0F172A',
            borderRadius: 4,
          },
          {
            label: 'Resolved Incidents',
            data: resolved,
            backgroundColor: '#16A34A',
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#475569' },
            grid: { color: '#E2E8F0' },
          },
          x: {
            ticks: { color: '#475569' },
            grid: { display: false },
          },
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 12,
              color: '#334155',
              font: { family: 'DM Sans, sans-serif', size: 12 },
            },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [months, reported, resolved]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label="Monthly Emergency Trend Chart" role="img" />
    </div>
  );
}

interface HorizontalBarProps {
  labels: string[];
  primaryData: number[];
  secondaryData?: number[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  ariaLabel: string;
}

export function HorizontalComparisonChart({
  labels,
  primaryData,
  secondaryData,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#EA580C',
  secondaryColor = '#16A34A',
  ariaLabel,
}: HorizontalBarProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const datasets = [
      {
        label: primaryLabel,
        data: primaryData,
        backgroundColor: primaryColor,
        borderRadius: 4,
      },
    ];
    if (secondaryData && secondaryLabel) {
      datasets.push({
        label: secondaryLabel,
        data: secondaryData,
        backgroundColor: secondaryColor,
        borderRadius: 4,
      });
    }

    const chart = new Chart(canvas, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            beginAtZero: true,
            ticks: { precision: 0, color: '#475569' },
            grid: { color: '#E2E8F0' },
          },
          y: {
            ticks: { color: '#1E293B' },
            grid: { display: false },
          },
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: { boxWidth: 12, color: '#334155' },
          },
        },
      },
    });
    return () => chart.destroy();
  }, [
    labels,
    primaryData,
    secondaryData,
    primaryLabel,
    secondaryLabel,
    primaryColor,
    secondaryColor,
  ]);

  return (
    <div className="relative h-64 w-full">
      <canvas ref={canvasRef} aria-label={ariaLabel} role="img" />
    </div>
  );
}
