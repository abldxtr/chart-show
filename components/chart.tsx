"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";

type ChartData =
  | [number, number | null] // single series
  | [number, (number | null)[]]; // multi series

interface ChartProps {
  title: string;
  data: ChartData[];
}

export default function Chart({ title, data }: ChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!data || data.length === 0) return;

    const isMulti = Array.isArray(data[0][1]);
    const margin = { top: 20, right: 30, bottom: 30, left: 40 };
    const width = 800 - margin.left - margin.right;
    const height = 300 - margin.top - margin.bottom;

    const svg = d3
      .select(svgRef.current)
      .attr("width", width + margin.left + margin.right)
      .attr("height", height + margin.top + margin.bottom)
      .selectAll("*")
      .remove();

    const g = d3
      .select(svgRef.current)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // X scale
    const x = d3
      .scaleLinear()
      .domain(d3.extent(data, (d) => d[0] as number) as [number, number])
      .range([0, width]);

    // Y scale
    const yValues = isMulti
      ? (data as [number, (number | null)[]][]).flatMap(
          (d) => d[1].filter((v) => v != null) as number[]
        )
      : (data as [number, number | null][])
          .filter((d) => d[1] != null)
          .map((d) => d[1] as number);

    const y = d3
      .scaleLinear()
      .domain(d3.extent(yValues) as [number, number])
      .nice()
      .range([height, 0]);

    // Axis
    g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x));
    g.append("g").call(d3.axisLeft(y));

    if (isMulti) {
      const colors = ["steelblue", "green", "red"];
      colors.forEach((color, idx) => {
        const line = d3
          .line<[number, (number | null)[]]>()
          .defined((d) => d[1][idx] != null)
          .x((d) => x(d[0]))
          .y((d) => y(d[1][idx] as number));

        g.append("path")
          .datum(data as [number, (number | null)[]][])
          .attr("fill", "none")
          .attr("stroke", color)
          .attr("stroke-width", 1.5)
          .attr("d", line);
      });
    } else {
      const line = d3
        .line<[number, number | null]>()
        .defined((d) => d[1] != null)
        .x((d) => x(d[0]))
        .y((d) => y(d[1] as number));

      g.append("path")
        .datum(data as [number, number | null][])
        .attr("fill", "none")
        .attr("stroke", "steelblue")
        .attr("stroke-width", 1.5)
        .attr("d", line);
    }
  }, [data]);

  return (
    <div style={{ marginBottom: "2rem" }}>
      <h2>{title}</h2>
      <svg ref={svgRef}></svg>
    </div>
  );
}
