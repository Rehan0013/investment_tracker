"use client";

import React, { useEffect, useRef } from "react";
import { useTheme } from "next-themes";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseAlpha: number;
  hasGlow: boolean;
  glowRadius: number;
  pulseSpeed: number;
  pulsePhase: number;
}

interface PointerState {
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  active: boolean;
  alpha: number;
}

export function ConstellationBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { resolvedTheme } = useTheme();
  const themeRef = useRef<string | undefined>(resolvedTheme);

  // Keep themeRef updated without restarting the animation loop
  useEffect(() => {
    themeRef.current = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let isTabVisible = true;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Particle storage
    const particles: Particle[] = [];

    // Pointer state (mouse / touch)
    const pointer: PointerState = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      active: false,
      alpha: 0,
    };

    // Check prefers-reduced-motion
    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let speedFactor = reducedMotionQuery.matches ? 0.2 : 1;

    const handleReducedMotionChange = (e: MediaQueryListEvent) => {
      speedFactor = e.matches ? 0.2 : 1;
    };
    reducedMotionQuery.addEventListener("change", handleReducedMotionChange);

    // Create a particle strictly inside the visible boundary
    const createParticle = (customX?: number, customY?: number): Particle => {
      // 22% of nodes have a prominent radiant halo (as seen in the reference image)
      const hasGlow = Math.random() < 0.22;
      const angle = Math.random() * Math.PI * 2;
      const baseSpeed = (Math.random() * 0.32 + 0.12) * speedFactor;
      const pad = hasGlow ? 14 : 6;

      const minX = pad;
      const maxX = Math.max(pad + 10, width - pad);
      const minY = pad;
      const maxY = Math.max(pad + 10, height - pad);

      const spawnX = customX !== undefined 
        ? Math.max(minX, Math.min(maxX, customX))
        : Math.random() * (maxX - minX) + minX;

      const spawnY = customY !== undefined
        ? Math.max(minY, Math.min(maxY, customY))
        : Math.random() * (maxY - minY) + minY;

      return {
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * baseSpeed,
        vy: Math.sin(angle) * baseSpeed,
        radius: hasGlow ? Math.random() * 0.8 + 1.8 : Math.random() * 0.6 + 1.2,
        baseAlpha: Math.random() * 0.35 + 0.6,
        hasGlow,
        glowRadius: hasGlow ? Math.random() * 6 + 10 : 0,
        pulseSpeed: Math.random() * 0.02 + 0.015,
        pulsePhase: Math.random() * Math.PI * 2,
      };
    };

    // Calculate particle count based on screen area with increased rich density
    const updateCanvasDimensions = () => {
      width = window.innerWidth;
      height = window.innerHeight;

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.scale(dpr, dpr);

      // Higher density: ~60-70 on mobile, ~140-160 on laptops, up to 210 on 1080p+
      const targetCount = Math.max(60, Math.min(220, Math.floor((width * height) / 8500)));

      // Clamp existing particles to new dimensions so none sit outside
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pad = p.hasGlow ? 14 : 6;
        p.x = Math.max(pad, Math.min(width - pad, p.x));
        p.y = Math.max(pad, Math.min(height - pad, p.y));
      }

      while (particles.length < targetCount) {
        particles.push(createParticle());
      }
      if (particles.length > targetCount) {
        particles.splice(targetCount);
      }
    };

    updateCanvasDimensions();

    // Re-sample on resize with slight debounce
    let resizeTimer: ReturnType<typeof setTimeout>;
    const handleResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        updateCanvasDimensions();
      }, 100);
    };
    window.addEventListener("resize", handleResize, { passive: true });

    // Interactive Card Spotlight & Touch/Hover Tracker
    let lastActiveCard: HTMLElement | null = null;

    const updateCardSpotlight = (clientX: number, clientY: number) => {
      try {
        const elem = document.elementFromPoint(clientX, clientY);
        const card = elem?.closest<HTMLElement>(".card-textured, .investment-card, [data-slot='card']");

        if (card) {
          if (lastActiveCard && lastActiveCard !== card) {
            lastActiveCard.style.setProperty("--card-active", "0");
          }
          lastActiveCard = card;
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mouse-x", `${clientX - rect.left}px`);
          card.style.setProperty("--mouse-y", `${clientY - rect.top}px`);
          card.style.setProperty("--card-active", "1");
        } else if (lastActiveCard) {
          lastActiveCard.style.setProperty("--card-active", "0");
          lastActiveCard = null;
        }
      } catch (e) {}
    };

    const clearCardSpotlight = () => {
      if (lastActiveCard) {
        lastActiveCard.style.setProperty("--card-active", "0");
        lastActiveCard = null;
      }
    };

    // Unified Pointer Tracker (Mouse + Touch Drag + Finger Gliding)
    const updatePointerCoords = (clientX: number, clientY: number) => {
      pointer.targetX = clientX;
      pointer.targetY = clientY;
      pointer.active = true;

      // On first interaction, snap instantly so lines don't fly from far away
      if (pointer.x < -500) {
        pointer.x = clientX;
        pointer.y = clientY;
      }

      updateCardSpotlight(clientX, clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointerCoords(e.clientX, e.clientY);
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointerCoords(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      pointer.active = false;
      clearCardSpotlight();
    };

    const onPointerCancel = () => {
      pointer.active = false;
      clearCardSpotlight();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        updatePointerCoords(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        updatePointerCoords(e.touches[0].clientX, e.touches[0].clientY);
      }
    };

    const onTouchEnd = () => {
      pointer.active = false;
      clearCardSpotlight();
    };

    // Listen on window and document for full gestures and finger gliding
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerCancel, { passive: true });
    window.addEventListener("mouseleave", onPointerCancel, { passive: true });

    document.addEventListener("touchmove", onTouchMove, { passive: true });
    document.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("touchend", onTouchEnd, { passive: true });
    document.addEventListener("touchcancel", onTouchEnd, { passive: true });

    // Battery / Background Tab Saver: pause loop when tab is hidden
    const handleVisibilityChange = () => {
      if (document.hidden) {
        isTabVisible = false;
        cancelAnimationFrame(animationFrameId);
      } else {
        isTabVisible = true;
        lastTime = performance.now();
        animationFrameId = requestAnimationFrame(render);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Main animation loop
    let lastTime = performance.now();
    let time = 0;

    const render = (currentTime: number) => {
      if (!isTabVisible) return;

      const deltaMs = currentTime - lastTime;
      lastTime = currentTime;
      // Cap delta time to prevent physics jump if tab stalled
      const dt = Math.min(deltaMs / 16.667, 2.5);
      time += 0.015 * dt;

      ctx.clearRect(0, 0, width, height);

      const isDark = themeRef.current === "dark" || document.documentElement.classList.contains("dark");

      // Dynamic theme color palette
      const dotColor = isDark ? "255, 255, 255" : "120, 119, 198";
      const lineColor = isDark ? "255, 255, 255" : "139, 92, 246";
      const glowColor = isDark ? "255, 255, 255" : "168, 85, 247";

      // Maximum distance for connecting nodes
      const maxDist = width < 768 ? 125 : 160;
      const maxDistSq = maxDist * maxDist;

      // Pointer interactive connection radius
      const pointerRadius = width < 768 ? 150 : 200;
      const pointerRadiusSq = pointerRadius * pointerRadius;

      // Ultra-responsive pointer tracking: immediate reaction to finger gliding & cursor hover
      pointer.x += (pointer.targetX - pointer.x) * (0.45 * dt);
      pointer.y += (pointer.targetY - pointer.y) * (0.45 * dt);
      pointer.alpha += ((pointer.active ? 1 : 0) - pointer.alpha) * (0.22 * dt);

      // 1. Update and position particles strictly inside visible screen bounds
      const count = particles.length;
      for (let i = 0; i < count; i++) {
        const p = particles[i];

        // Organic slight drift
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Strict inner boundary so no particle ever leaves the visible viewport
        const pad = p.hasGlow ? 12 : 5;
        const minX = pad;
        const maxX = width - pad;
        const minY = pad;
        const maxY = height - pad;

        if (p.x <= minX) {
          p.x = minX;
          p.vx = Math.abs(p.vx);
        } else if (p.x >= maxX) {
          p.x = maxX;
          p.vx = -Math.abs(p.vx);
        }

        if (p.y <= minY) {
          p.y = minY;
          p.vy = Math.abs(p.vy);
        } else if (p.y >= maxY) {
          p.y = maxY;
          p.vy = -Math.abs(p.vy);
        }

        // Pointer proximity physics (gentle fluid deflection when gliding)
        if (pointer.alpha > 0.05) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const dSq = dx * dx + dy * dy;

          if (dSq < pointerRadiusSq && dSq > 4) {
            const dist = Math.sqrt(dSq);
            const force = (1 - dist / pointerRadius) * 0.45 * pointer.alpha;
            // Push particle slightly away
            p.vx += (dx / dist) * force * 0.15 * dt;
            p.vy += (dy / dist) * force * 0.15 * dt;

            // Re-enforce strict inner bounds immediately after push
            if (p.x < minX) { p.x = minX; p.vx = Math.abs(p.vx); }
            if (p.x > maxX) { p.x = maxX; p.vx = -Math.abs(p.vx); }
            if (p.y < minY) { p.y = minY; p.vy = Math.abs(p.vy); }
            if (p.y > maxY) { p.y = maxY; p.vy = -Math.abs(p.vy); }
          }
        }

        // Friction damping to return velocities to calm cruising speed
        p.vx *= 0.99;
        p.vy *= 0.99;
      }

      // 2. Draw connecting lines between particles
      ctx.lineWidth = 0.85;

      for (let i = 0; i < count; i++) {
        const p1 = particles[i];

        for (let j = i + 1; j < count; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dSq = dx * dx + dy * dy;

          if (dSq < maxDistSq) {
            const dist = Math.sqrt(dSq);
            // Alpha falls off smoothly with distance
            const alpha = (1 - dist / maxDist) * (isDark ? 0.36 : 0.25);

            ctx.strokeStyle = `rgba(${lineColor}, ${alpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
          }
        }

        // Connect particles to pointer if active (responds dynamically when gliding finger)
        if (pointer.alpha > 0.02) {
          const dx = p1.x - pointer.x;
          const dy = p1.y - pointer.y;
          const dSq = dx * dx + dy * dy;

          if (dSq < pointerRadiusSq) {
            const dist = Math.sqrt(dSq);
            const lineAlpha = (1 - dist / pointerRadius) * 0.65 * pointer.alpha;

            ctx.strokeStyle = `rgba(${lineColor}, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      // 3. Draw particles & glowing hubs
      for (let i = 0; i < count; i++) {
        const p = particles[i];

        // Gentle sinusoidal twinkle
        const pulse = Math.sin(time * p.pulseSpeed * 60 + p.pulsePhase);
        const currentAlpha = Math.min(1, Math.max(0.2, p.baseAlpha + pulse * 0.18));

        // Radiant halo for special constellation hub nodes
        if (p.hasGlow) {
          const haloGrad = ctx.createRadialGradient(
            p.x,
            p.y,
            0,
            p.x,
            p.y,
            p.glowRadius * (1 + pulse * 0.15)
          );
          haloGrad.addColorStop(0, `rgba(${glowColor}, ${isDark ? 0.45 : 0.28})`);
          haloGrad.addColorStop(0.5, `rgba(${glowColor}, ${isDark ? 0.15 : 0.08})`);
          haloGrad.addColorStop(1, `rgba(${glowColor}, 0)`);

          ctx.fillStyle = haloGrad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.glowRadius * (1 + pulse * 0.15), 0, Math.PI * 2);
          ctx.fill();
        }

        // Core bright point
        ctx.fillStyle = `rgba(${dotColor}, ${currentAlpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Draw pointer glow hub if active (glides smoothly under finger / cursor)
      if (pointer.alpha > 0.02) {
        const pGlow = ctx.createRadialGradient(
          pointer.x,
          pointer.y,
          0,
          pointer.x,
          pointer.y,
          18
        );
        pGlow.addColorStop(0, `rgba(${glowColor}, ${0.5 * pointer.alpha})`);
        pGlow.addColorStop(0.5, `rgba(${glowColor}, ${0.15 * pointer.alpha})`);
        pGlow.addColorStop(1, `rgba(${glowColor}, 0)`);

        ctx.fillStyle = pGlow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = `rgba(${dotColor}, ${0.9 * pointer.alpha})`;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerCancel);
      window.removeEventListener("mouseleave", onPointerCancel);
      document.removeEventListener("touchmove", onTouchMove);
      document.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("touchend", onTouchEnd);
      document.removeEventListener("touchcancel", onTouchEnd);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      reducedMotionQuery.removeEventListener("change", handleReducedMotionChange);
      clearCardSpotlight();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        pointerEvents: "none",
        zIndex: 0,
      }}
    />
  );
}
