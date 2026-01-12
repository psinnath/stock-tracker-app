// src/components/StockChart.js
// Simple line chart for stock price history (Web compatible)

import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Platform } from 'react-native';

export default function StockChart({ data, height = 200, width = 350 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || !data || data.length === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    
    // Set canvas size accounting for device pixel ratio
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    // Chart dimensions
    const padding = { top: 20, right: 20, bottom: 30, left: 50 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;

    // Get price range
    const prices = data.map(d => d.close);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice || 1;

    // Determine color based on trend
    const isPositive = data[data.length - 1].close >= data[0].close;
    const lineColor = isPositive ? '#4ade80' : '#f87171';
    const fillColor = isPositive ? 'rgba(74, 222, 128, 0.15)' : 'rgba(248, 113, 113, 0.15)';

    // Calculate points
    const points = data.map((d, index) => ({
      x: padding.left + (index / (data.length - 1)) * chartWidth,
      y: padding.top + (1 - (d.close - minPrice) / priceRange) * chartHeight,
    }));

    // Draw grid lines
    ctx.strokeStyle = '#2a2a4e';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = padding.top + (i / 4) * chartHeight;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(width - padding.right, y);
      ctx.stroke();
    }

    // Draw area fill
    ctx.fillStyle = fillColor;
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(point => ctx.lineTo(point.x, point.y));
    ctx.lineTo(points[points.length - 1].x, padding.top + chartHeight);
    ctx.lineTo(points[0].x, padding.top + chartHeight);
    ctx.closePath();
    ctx.fill();

    // Draw line
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach(point => ctx.lineTo(point.x, point.y));
    ctx.stroke();

    // Draw points at start, middle, end
    [0, Math.floor(points.length / 2), points.length - 1].forEach(idx => {
      ctx.fillStyle = lineColor;
      ctx.beginPath();
      ctx.arc(points[idx].x, points[idx].y, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw price labels
    ctx.fillStyle = '#888888';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`$${maxPrice.toFixed(2)}`, padding.left - 5, padding.top + 4);
    ctx.fillText(`$${((maxPrice + minPrice) / 2).toFixed(2)}`, padding.left - 5, padding.top + chartHeight / 2 + 4);
    ctx.fillText(`$${minPrice.toFixed(2)}`, padding.left - 5, padding.top + chartHeight + 4);

    // Draw date labels
    ctx.textAlign = 'center';
    ctx.fillText(data[0].date, padding.left, height - 10);
    ctx.fillText(data[data.length - 1].date, width - padding.right, height - 10);

  }, [data, width, height]);

  if (!data || data.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.noDataText}>No chart data available</Text>
      </View>
    );
  }

  if (Platform.OS === 'web') {
    return (
      <View style={[styles.container, { height }]}>
        <canvas ref={canvasRef} style={styles.canvas} />
      </View>
    );
  }

  // Fallback for native (basic display)
  const isPositive = data[data.length - 1].close >= data[0].close;
  return (
    <View style={[styles.container, { height }]}>
      <Text style={[styles.trendText, { color: isPositive ? '#4ade80' : '#f87171' }]}>
        {isPositive ? '📈' : '📉'} {data[0].date} - {data[data.length - 1].date}
      </Text>
      <Text style={styles.priceRangeText}>
        Low: ${Math.min(...data.map(d => d.close)).toFixed(2)} | High: ${Math.max(...data.map(d => d.close)).toFixed(2)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1e1e3a',
    borderRadius: 12,
    padding: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  canvas: {
    borderRadius: 8,
  },
  noDataText: {
    color: '#888888',
    textAlign: 'center',
  },
  trendText: {
    fontSize: 18,
    marginBottom: 10,
  },
  priceRangeText: {
    color: '#888888',
    fontSize: 14,
  },
});
