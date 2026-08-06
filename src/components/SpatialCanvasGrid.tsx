'use client'

import React, { useEffect, useRef } from 'react'

export default function SpatialCanvasGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationFrameId: number
    let width = (canvas.width = window.innerWidth)
    let height = (canvas.height = window.innerHeight)

    let mouseX = width / 2
    let mouseY = height / 2

    const handleResize = () => {
      if (!canvas) return
      width = canvas.width = window.innerWidth
      height = canvas.height = window.innerHeight
    }

    const handleMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX
      mouseY = e.clientY
    }

    window.addEventListener('resize', handleResize)
    window.addEventListener('mousemove', handleMouseMove)

    // Particle nodes
    const nodeCount = Math.min(50, Math.floor(width / 30))
    const nodes: { x: number; y: number; vx: number; vy: number; radius: number; hue: number }[] = []

    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        radius: Math.random() * 2 + 1.5,
        hue: Math.random() > 0.5 ? 160 : 260 // emerald (160) or violet (260)
      })
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height)

      // Draw faint spatial grid
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
      ctx.lineWidth = 1
      const gridSize = 60
      for (let x = 0; x < width; x += gridSize) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, height)
        ctx.stroke()
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(width, y)
        ctx.stroke()
      }

      // Draw mouse cursor glow aura
      const mouseGlow = ctx.createRadialGradient(mouseX, mouseY, 0, mouseX, mouseY, 280)
      mouseGlow.addColorStop(0, 'rgba(16, 185, 129, 0.08)')
      mouseGlow.addColorStop(0.5, 'rgba(139, 92, 246, 0.04)')
      mouseGlow.addColorStop(1, 'transparent')
      ctx.fillStyle = mouseGlow
      ctx.fillRect(0, 0, width, height)

      // Update & render nodes
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i]
        node.x += node.vx
        node.y += node.vy

        if (node.x < 0 || node.x > width) node.vx *= -1
        if (node.y < 0 || node.y > height) node.vy *= -1

        // Parallax slight move towards mouse
        const dx = mouseX - node.x
        const dy = mouseY - node.y
        const dist = Math.sqrt(dx * dx + dy * dy)
        if (dist < 180) {
          node.x += (dx / dist) * 0.3
          node.y += (dy / dist) * 0.3
        }

        ctx.beginPath()
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2)
        ctx.fillStyle = node.hue === 160 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(139, 92, 246, 0.8)'
        ctx.shadowColor = node.hue === 160 ? '#10b981' : '#8b5cf6'
        ctx.shadowBlur = 8
        ctx.fill()
        ctx.shadowBlur = 0

        // Connect nearby nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const other = nodes[j]
          const ndx = other.x - node.x
          const ndy = other.y - node.y
          const ndist = Math.sqrt(ndx * ndx + ndy * ndy)

          if (ndist < 140) {
            ctx.beginPath()
            ctx.moveTo(node.x, node.y)
            ctx.lineTo(other.x, other.y)
            const alpha = (1 - ndist / 140) * 0.2
            ctx.strokeStyle = node.hue === 160 ? `rgba(16, 185, 129, ${alpha})` : `rgba(139, 92, 246, ${alpha})`
            ctx.lineWidth = 1
            ctx.stroke()
          }
        }
      }

      animationFrameId = requestAnimationFrame(render)
    }

    render()

    return () => {
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('mousemove', handleMouseMove)
      cancelAnimationFrame(animationFrameId)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-0"
      style={{ opacity: 0.85 }}
    />
  )
}
