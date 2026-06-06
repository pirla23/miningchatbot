import React, { useEffect, useRef } from "react";

export function ParticleStage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Particle pool definition
    interface DustParticle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      size: number;
      alpha: number;
      color: string;
      swaySeed: number;
    }

    const particles: DustParticle[] = [];
    const particleCount = 45;

    // Build the initial list of mining dust particles
    for (let i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() * 0.2 - 0.1),
        vy: -(Math.random() * 0.4 + 0.1), // Float upwards
        size: Math.random() * 1.5 + 0.5,
        alpha: Math.random() * 0.5 + 0.1,
        color: i % 5 === 0 ? "rgba(250, 204, 21, 0.4)" : "rgba(255, 255, 255, 0.25)", // Amber vs White
        swaySeed: Math.random() * 100
      });
    }

    // Interactive ambient searchlights
    interface Searchlight {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
    }

    const lights: Searchlight[] = [
      { x: width * 0.2, y: height * 0.8, vx: 0.1, vy: -0.05, radius: 240, color: "rgba(6, 182, 212, 0.02)" }, // Cyan bloom
      { x: width * 0.8, y: height * 0.3, vx: -0.1, vy: 0.08, radius: 280, color: "rgba(234, 179, 8, 0.015)" } // Mining gold bloom
    ];

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: entryWidth, height: entryHeight } = entry.contentRect;
        width = canvas.width = entryWidth;
        height = canvas.height = entryHeight;
      }
    });

    if (canvas.parentElement) {
      resizeObserver.observe(canvas.parentElement);
    }

    function animate(time: number) {
      ctx!.clearRect(0, 0, width, height);

      // 1. Draw soft searchlight blooms
      lights.forEach((light) => {
        // Move searchlights
        light.x += light.vx;
        light.y += light.vy;

        // Bounce searchlights off bounds
        if (light.x < 0 || light.x > width) light.vx *= -1;
        if (light.y < 0 || light.y > height) light.vy *= -1;

        const gradient = ctx!.createRadialGradient(
          light.x,
          light.y,
          0,
          light.x,
          light.y,
          light.radius
        );
        gradient.addColorStop(0, light.color);
        gradient.addColorStop(1, "rgba(0, 0, 0, 0)");

        ctx!.fillStyle = gradient;
        ctx!.beginPath();
        ctx!.arc(light.x, light.y, light.radius, 0, Math.PI * 2);
        ctx!.fill();
      });

      // 2. Draw geological safety lasers (ultra-thin subtle amber ambient laser bounds)
      ctx!.strokeStyle = "rgba(234, 179, 8, 0.02)";
      ctx!.lineWidth = 0.5;
      ctx!.beginPath();
      // Draw a subtle horizontal laser bound at bottom and middle
      ctx!.moveTo(0, height * 0.85);
      ctx!.lineTo(width, height * 0.85);
      ctx!.moveTo(0, height * 0.15);
      ctx!.lineTo(width, height * 0.15);
      ctx!.stroke();

      // 3. Draw and update fine dust particles
      particles.forEach((p) => {
        // Sway naturally with a sine wave
        p.swaySeed += 0.005;
        const sway = Math.sin(p.swaySeed) * 0.15;

        p.x += p.vx + sway;
        p.y += p.vy;

        // Recycle particles to bottom if they exceed the top height boundary
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        ctx!.fillStyle = p.color;
        ctx!.globalAlpha = p.alpha;
        ctx!.beginPath();
        ctx!.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx!.fill();
      });

      ctx!.globalAlpha = 1.0; // Reset alpha
      animationFrameId = requestAnimationFrame(animate);
    }

    animate(0);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 pointer-events-none w-full h-full z-0 select-none opacity-40 mix-blend-screen"
    />
  );
}
