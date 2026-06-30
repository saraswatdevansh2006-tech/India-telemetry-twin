"use client";

import React, { useEffect, useRef } from "react";
import { useMap } from "react-leaflet";
import type { H3CellState } from "@/types/climate";

interface WeatherOverlayProps {
  cells: H3CellState[];
  metric: string;
}

interface Particle {
  lat: number;
  lng: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: "heat" | "wind";
  wobbleSpeed?: number;
  phase?: number;
  history?: { lat: number; lng: number }[];
}

export default function WeatherOverlay({ cells, metric }: WeatherOverlayProps) {
  const map = useMap();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationFrameRef = useRef<number | null>(null);

  useEffect(() => {
    const updateCanvasSize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const size = map.getSize();
      canvas.width = size.x;
      canvas.height = size.y;
    };

    updateCanvasSize();
    map.on("resize move zoom", updateCanvasSize);

    return () => {
      map.off("resize move zoom", updateCanvasSize);
    };
  }, [map]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Heat particles spawn from areas with temp > 30 or high heatwaveRisk
    const hotCells = cells.filter((c) => c.temperature > 30 || c.heatwaveRisk > 50);
    // Wind particles spawn from areas with wind speed > 15
    const windyCells = cells.filter((c) => c.windSpeed > 15);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const currentParticles = particlesRef.current;

      particlesRef.current = currentParticles
        .map((p) => {
          p.life -= 1;

          if (p.type === "heat") {
            p.phase = (p.phase || 0) + (p.wobbleSpeed || 0.05);
            // Heat rises slightly (lat increase) and wobbles
            p.lat += p.vy;
            p.lng += Math.sin(p.phase) * 0.002;
          } else if (p.type === "wind") {
            // Wind flows eastward
            p.lat += p.vy;
            p.lng += p.vx;

            if (!p.history) p.history = [];
            p.history.push({ lat: p.lat, lng: p.lng });
            if (p.history.length > 6) {
              p.history.shift();
            }
          }

          return p;
        })
        .filter((p) => p.life > 0);

      // Maintain particle density
      if (particlesRef.current.length < 350) {
        // Spawn heat shimmers
        if (hotCells.length > 0 && Math.random() < 0.25) {
          const cell = hotCells[Math.floor(Math.random() * hotCells.length)];
          const lat = cell.lat + (Math.random() - 0.5) * 0.08;
          const lng = cell.lng + (Math.random() - 0.5) * 0.08;
          particlesRef.current.push({
            lat,
            lng,
            vx: 0,
            vy: 0.0015 + Math.random() * 0.0015,
            life: 30 + Math.random() * 30,
            maxLife: 60,
            size: 6 + Math.random() * 8,
            color: `rgba(${230 + Math.floor(Math.random() * 25)}, ${70 + Math.floor(Math.random() * 60)}, 30, `,
            type: "heat",
            wobbleSpeed: 0.04 + Math.random() * 0.06,
            phase: Math.random() * Math.PI * 2,
          });
        }

        // Spawn wind streamlines
        if (windyCells.length > 0 && Math.random() < 0.35) {
          const cell = windyCells[Math.floor(Math.random() * windyCells.length)];
          const lat = cell.lat + (Math.random() - 0.5) * 0.08;
          const lng = cell.lng + (Math.random() - 0.5) * 0.08;
          particlesRef.current.push({
            lat,
            lng,
            vx: 0.0035 + Math.random() * 0.004,
            vy: (Math.random() - 0.5) * 0.0012,
            life: 45 + Math.random() * 35,
            maxLife: 80,
            size: 1.5 + Math.random() * 1.5,
            color: "rgba(56, 189, 248, ",
            type: "wind",
            history: [{ lat, lng }],
          });
        }
      }

      particlesRef.current.forEach((p) => {
        const pt = map.latLngToContainerPoint([p.lat, p.lng]);
        const alpha = p.life / p.maxLife;

        if (p.type === "heat") {
          ctx.beginPath();
          const grad = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, p.size);
          grad.addColorStop(0, `${p.color}${alpha * 0.7})`);
          grad.addColorStop(0.4, `${p.color}${alpha * 0.25})`);
          grad.addColorStop(1, `${p.color}0)`);
          ctx.fillStyle = grad;
          ctx.arc(pt.x, pt.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === "wind" && p.history && p.history.length > 1) {
          ctx.beginPath();
          const startPt = map.latLngToContainerPoint([p.history[0].lat, p.history[0].lng]);
          ctx.moveTo(startPt.x, startPt.y);

          for (let i = 1; i < p.history.length; i++) {
            const histPt = map.latLngToContainerPoint([p.history[i].lat, p.history[i].lng]);
            ctx.lineTo(histPt.x, histPt.y);
          }

          ctx.strokeStyle = `${p.color}${alpha * 0.55})`;
          ctx.lineWidth = p.size;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animationFrameRef.current = requestAnimationFrame(animate);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [cells, map, metric]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-[450]"
      style={{ mixBlendMode: "screen" }}
    />
  );
}
