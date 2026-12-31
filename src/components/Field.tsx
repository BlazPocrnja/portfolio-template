import { useEffect, useRef } from 'react';
import { createField, type FieldOptions, type FieldTone } from '@/lib/field';

interface Props extends FieldOptions {
  className?: string;
  tone?: FieldTone;
  /** False parks the renderer, for a field nobody can currently see. */
  active?: boolean;
}

/** A liquid ground that fills its positioned parent. See lib/field.ts. */
export default function Field({ className, active = true, mode = 'hide', tone = mode === 'cerused' ? 'ground' : mode === 'ember' ? 'ember' : 'heat', scale, seed, speed, grain, fringe, soft, onPaint }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<ReturnType<typeof createField>>(null);

  useEffect(() => {
    if (!ref.current) return;
    handle.current = createField(ref.current, { mode, scale, seed, speed, grain, fringe, soft, onPaint });
    return () => {
      handle.current?.destroy();
      handle.current = null;
    };
  }, [mode, tone, scale, seed, speed, grain, fringe, soft, onPaint]);

  useEffect(() => {
    handle.current?.setActive(active);
  }, [active]);

  return (
    <canvas
      ref={ref}
      className={`field field-${mode} field-tone-${tone}${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    />
  );
}
