import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { Eraser } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface SignaturePadHandle {
  clear: () => void
  toDataURL: () => string | null
}

function fillWhite(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const ratio = window.devicePixelRatio || 1
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.fillStyle = "#ffffff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.restore()
  ctx.scale(ratio, ratio)
}

const SignaturePad = forwardRef<
  SignaturePadHandle,
  { className?: string; initialImage?: string | null }
>(function SignaturePad({ className, initialImage }, ref) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const drawing = useRef(false)
    const lastPoint = useRef<{ x: number; y: number } | null>(null)
    const [isEmpty, setIsEmpty] = useState(!initialImage)

    useEffect(() => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext("2d")
      if (!canvas || !ctx) return

      const ratio = window.devicePixelRatio || 1
      const rect = canvas.getBoundingClientRect()
      canvas.width = rect.width * ratio
      canvas.height = rect.height * ratio

      fillWhite(canvas, ctx)
      ctx.lineWidth = 2
      ctx.lineCap = "round"
      ctx.lineJoin = "round"
      ctx.strokeStyle = "#0f172a"

      if (initialImage) {
        const img = new Image()
        img.onload = () => {
          const scale = Math.min(rect.width / img.width, rect.height / img.height, 1)
          const drawWidth = img.width * scale
          const drawHeight = img.height * scale
          ctx.drawImage(
            img,
            (rect.width - drawWidth) / 2,
            (rect.height - drawHeight) / 2,
            drawWidth,
            drawHeight
          )
        }
        img.src = initialImage
      }
      // Only preload once on mount — this is a starting point for the canvas,
      // not a controlled value to keep re-syncing while the user is drawing.
    }, [])

    function getPoint(event: ReactPointerEvent<HTMLCanvasElement>) {
      const rect = event.currentTarget.getBoundingClientRect()
      return { x: event.clientX - rect.left, y: event.clientY - rect.top }
    }

    function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
      event.currentTarget.setPointerCapture(event.pointerId)
      drawing.current = true
      lastPoint.current = getPoint(event)
      setIsEmpty(false)
    }

    function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
      if (!drawing.current) return
      const ctx = canvasRef.current?.getContext("2d")
      if (!ctx || !lastPoint.current) return

      const point = getPoint(event)
      ctx.beginPath()
      ctx.moveTo(lastPoint.current.x, lastPoint.current.y)
      ctx.lineTo(point.x, point.y)
      ctx.stroke()
      lastPoint.current = point
    }

    function stopDrawing() {
      drawing.current = false
      lastPoint.current = null
    }

    function clear() {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext("2d")
      if (canvas && ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        fillWhite(canvas, ctx)
      }
      setIsEmpty(true)
    }

    useImperativeHandle(ref, () => ({
      clear,
      toDataURL: () => {
        if (isEmpty) return null
        return canvasRef.current?.toDataURL("image/png") ?? null
      },
    }))

    return (
      <div className={className}>
        <div className="relative overflow-hidden rounded-lg border border-input">
          <canvas
            ref={canvasRef}
            className="h-40 w-full touch-none cursor-crosshair"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={stopDrawing}
            onPointerLeave={stopDrawing}
            onPointerCancel={stopDrawing}
          />
          {isEmpty && (
            <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-neutral-400">
              Sign here
            </p>
          )}
        </div>
        <div className={cn("mt-2 flex justify-end", isEmpty && "invisible")}>
          <Button type="button" variant="ghost" size="sm" onClick={clear}>
            <Eraser />
            Clear
          </Button>
        </div>
      </div>
    )
  }
)

export default SignaturePad
