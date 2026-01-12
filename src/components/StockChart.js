// src/components/StockChart.js
// Simple line chart for stock price history

import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';

const { width: screenWidth } = Dimensions.get('window');

export default function StockChart({ data, height = 200 }) {
  if (!data || data.length === 0) {
    return (
      <View style={[styles.container, { height }]}>
        <Text style={styles.noDataText}>No chart data available</Text>
      </View>
    );
  }

  // Get price range for scaling
  const prices = data.map(d => d.close);
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const priceRange = maxPrice - minPrice || 1; // Avoid division by zero

  // Chart dimensions
  const chartWidth = screenWidth - 80; // Padding for labels
  const chartHeight = height - 50; // Padding for labels
  const padding = { top: 20, right: 20, bottom: 30, left: 40 };

  // Calculate points for the line
  const points = data.map((d, index) => {
    const x = padding.left + (index / (data.length - 1)) * (chartWidth - padding.left - padding.right);
    const y = padding.top + (1 - (d.close - minPrice) / priceRange) * (chartHeight - padding.top - padding.bottom);
    return { x, y, ...d };
  });

  // Create SVG path
  const pathData = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');

  // Determine if overall trend is up or down
  const isPositive = data[data.length - 1].close >= data[0].close;
  const lineColor = isPositive ? '#4ade80' : '#f87171';

  // Create area fill path
  const areaPath = `${pathData} L ${points[points.length - 1].x} ${chartHeight - padding.bottom} L ${padding.left} ${chartHeight - padding.bottom} Z`;

  return (
    <View style={[styles.container, { height }]}>
      <svg width={chartWidth} height={chartHeight} style={styles.svg}>
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
          const y = padding.top + ratio * (chartHeight - padding.top - padding.bottom);
          return (
            <line
              key={index}
              x1={padding.left}
              y1={y}
              x2={chartWidth - padding.right}
              y2={y}
              stroke="#2a2a4e"
              strokeWidth="1"
            />
          );
        })}

        {/* Area fill */}
        <path
          d={areaPath}
          fill={isPositive ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)'}
        />

        {/* Price line */}
        <path
          d={pathData}
          fill="none"
          stroke={lineColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Data points (show first, last, and middle) */}
        {[0, Math.floor(points.length / 2), points.length - 1].map((idx) => (
          <circle
            key={idx}
            cx={points[idx].x}
            cy={points[idx].y}
            r="4"
            fill={lineColor}
          />
        ))}
      </svg>

      {/* Price labels */}
      <View style={styles.priceLabels}>
        <Text style={styles.priceLabel}>${maxPrice.toFixed(2)}</Text>
        <Text style={styles.priceLabel}>${((maxPrice + minPrice) / 2).toFixed(2)}</Text>
        <Text style={styles.priceLabel}>${minPrice.toFixed(2)}</Text>
      </View>

      {/* Date labels */}
      <View style={styles.dateLabels}>
        <Text style={styles.dateLabel}>{data[0].date}</Text>
        <Text style={styles.dateLabel}>{data[data.length - 1].date}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1e1e3a',
    borderRadius: 12,
    padding: 10,
    position: 'relative',
  },
  svg: {
    alignSelf: 'center',
  },
  noDataText: {
    color: '#888888',
    textAlign: 'center',
    marginTop: 80,
  },
  priceLabels: {
    position: 'absolute',
    left: 5,
    top: 20,
    bottom: 30,
    justifyContent: 'space-between',
  },
  priceLabel: {
    color: '#888888',
    fontSize: 10,
  },
  dateLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 40,
    marginTop: 5,
  },
  dateLabel: {
    color: '#888888',
    fontSize: 10,
  },
});
