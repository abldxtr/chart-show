"use client";

import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";

interface ChartData {
  title: string;
  data: Array<[number, number | number[] | null]>;
}

interface D3ChartProps {
  data: ChartData[];
  width?: number;
  height?: number;
}

export default function D3Chart({
  data,
  width = 800,
  height = 400,
}: D3ChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [selectedChart, setSelectedChart] = useState<string>("");

  useEffect(() => {
    if (data.length > 0 && !selectedChart) {
      setSelectedChart(data[0].title);
    }
  }, [data, selectedChart]);

  useEffect(() => {
    if (!selectedChart || !svgRef.current) return;

    const chartDataset = data.find((d) => d.title === selectedChart);
    if (!chartDataset) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    const margin = { top: 40, right: 120, bottom: 60, left: 60 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const chartData = chartDataset.data;

    // Filter out null values and determine if it's multi-series
    const validData = chartData.filter((d) => d[1] !== null);
    const isMultiSeries =
      validData.length > 0 && Array.isArray(validData[0][1]);

    if (validData.length === 0) return;

    // Create scales
    const xExtent = d3.extent(validData, (d) => d[0]) as [number, number];
    const xScale = d3.scaleLinear().domain(xExtent).range([0, innerWidth]);

    let yScale: d3.ScaleLinear<number, number>;
    let seriesLabels: string[] = [];

    if (isMultiSeries) {
      const allValues = validData.flatMap((d) => {
        const values = d[1] as number[];
        return values.filter((v) => v !== null);
      });
      const yExtent = d3.extent(allValues) as [number, number];
      yScale = d3.scaleLinear().domain(yExtent).range([innerHeight, 0]);

      const firstValidEntry = validData[0][1] as number[];
      seriesLabels = firstValidEntry.map((_, i) => `Series ${i + 1}`);
    } else {
      const yExtent = d3.extent(validData, (d) => d[1] as number) as [
        number,
        number
      ];
      yScale = d3.scaleLinear().domain(yExtent).range([innerHeight, 0]);
    }

    // Create main group
    const g = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // Add axes
    g.append("g")
      .attr("transform", `translate(0,${innerHeight})`)
      .call(d3.axisBottom(xScale))
      .append("text")
      .attr("x", innerWidth / 2)
      .attr("y", 40)
      .attr("fill", "black")
      .style("text-anchor", "middle")
      .text("Time");

    g.append("g")
      .call(d3.axisLeft(yScale))
      .append("text")
      .attr("transform", "rotate(-90)")
      .attr("y", -40)
      .attr("x", -innerHeight / 2)
      .attr("fill", "black")
      .style("text-anchor", "middle")
      .text("Value");

    // Create line generator
    const line = d3
      .line<[number, number]>()
      .x((d) => xScale(d[0]))
      .y((d) => yScale(d[1]))
      .defined((d) => d[1] !== null);

    const colors = [
      "#2563eb",
      "#dc2626",
      "#059669",
      "#d97706",
      "#7c3aed",
      "#db2777",
    ];

    if (isMultiSeries) {
      // Multi-series chart with different colors
      const seriesCount = (validData[0][1] as number[]).length;

      for (let i = 0; i < seriesCount; i++) {
        const seriesData = validData
          .map((d) => {
            const values = d[1] as number[];
            return [d[0], values[i]] as [number, number];
          })
          .filter((d) => d[1] !== null);

        if (seriesData.length > 0) {
          g.append("path")
            .datum(seriesData)
            .attr("fill", "none")
            .attr("stroke", colors[i % colors.length])
            .attr("stroke-width", 2)
            .attr("d", line);

          // Add dots for data points
          g.selectAll(`.dot-series-${i}`)
            .data(seriesData)
            .enter()
            .append("circle")
            .attr("class", `dot-series-${i}`)
            .attr("cx", (d) => xScale(d[0]))
            .attr("cy", (d) => yScale(d[1]))
            .attr("r", 2)
            .attr("fill", colors[i % colors.length]);
        }
      }

      const legend = g
        .append("g")
        .attr("class", "legend")
        .attr("transform", `translate(${innerWidth + 20}, 20)`);

      seriesLabels.forEach((label, i) => {
        const legendRow = legend
          .append("g")
          .attr("transform", `translate(0, ${i * 20})`);

        legendRow
          .append("rect")
          .attr("width", 15)
          .attr("height", 15)
          .attr("fill", colors[i % colors.length]);

        legendRow
          .append("text")
          .attr("x", 20)
          .attr("y", 12)
          .style("font-size", "12px")
          .text(label);
      });
    } else {
      // Single series chart
      const singleSeriesData = validData.map(
        (d) => [d[0], d[1] as number] as [number, number]
      );

      g.append("path")
        .datum(singleSeriesData)
        .attr("fill", "none")
        .attr("stroke", colors[0])
        .attr("stroke-width", 2)
        .attr("d", line);

      // Add dots for data points
      g.selectAll(".dot")
        .data(singleSeriesData)
        .enter()
        .append("circle")
        .attr("class", "dot")
        .attr("cx", (d) => xScale(d[0]))
        .attr("cy", (d) => yScale(d[1]))
        .attr("r", 2)
        .attr("fill", colors[0]);
    }

    // Add title
    svg
      .append("text")
      .attr("x", width / 2)
      .attr("y", 25)
      .attr("text-anchor", "middle")
      .style("font-size", "18px")
      .style("font-weight", "bold")
      .text(selectedChart);
  }, [selectedChart, data, width, height]);

  return (
    <div className="w-full">
      <div className="mb-6">
        <label
          htmlFor="chart-select"
          className="block text-sm font-medium mb-2"
        >
          Select Chart:
        </label>
        <select
          id="chart-select"
          value={selectedChart}
          onChange={(e) => setSelectedChart(e.target.value)}
          className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
        >
          {data.map((dataset) => (
            <option key={dataset.title} value={dataset.title}>
              {dataset.title}
            </option>
          ))}
        </select>
      </div>
      <div className="border rounded-lg p-4 bg-white shadow-sm">
        <svg
          ref={svgRef}
          width={width}
          height={height}
          className="w-full h-auto"
        />
      </div>
    </div>
  );
}
