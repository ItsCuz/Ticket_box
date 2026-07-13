'use client';

import React, { useEffect, useState, useRef } from 'react';
import { Loader2 } from 'lucide-react';

interface SvgMapRendererProps {
  svgUrl: string;
  dataRefAttribute: string; // e.g., 'data-zone-ref' or 'data-seat-ref'
  onItemClick?: (refId: string) => void;
  getItemStyle?: (refId: string) => React.CSSProperties;
  getItemClass?: (refId: string) => string;
}

export function SvgMapRenderer({
  svgUrl,
  dataRefAttribute,
  onItemClick,
  getItemStyle,
  getItemClass,
}: SvgMapRendererProps) {
  const [svgContent, setSvgContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchSvg = async () => {
      try {
        setLoading(true);
        const res = await fetch(svgUrl);
        if (!res.ok) throw new Error('Failed to load SVG map');
        const text = await res.text();
        if (isMounted) {
          setSvgContent(text);
          setError(null);
        }
      } catch {
        if (isMounted) setError('Could not load the interactive map.');
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    fetchSvg();
    return () => {
      isMounted = false;
    };
  }, [svgUrl]);

  // Apply dynamic styles and event listeners after SVG is injected
  useEffect(() => {
    if (!svgContent || !containerRef.current) return;

    const container = containerRef.current;
    const dataRefElements = container.querySelectorAll(`[${dataRefAttribute}]`);
    const elements =
      dataRefElements.length > 0
        ? dataRefElements
        : container.querySelectorAll(
            'path[id], rect[id], circle[id], polygon[id], ellipse[id]',
          );

    const handleClick = (e: Event) => {
      const targetEl = e.currentTarget as Element;
      const target =
        targetEl.getAttribute(dataRefAttribute) || targetEl.getAttribute('id');
      if (target && onItemClick) {
        onItemClick(target);
      }
    };

    elements.forEach((el) => {
      const refId = el.getAttribute(dataRefAttribute) || el.getAttribute('id');
      if (!refId) return;

      // Apply dynamic styles if provided
      if (getItemStyle) {
        const style = getItemStyle(refId);
        Object.assign((el as HTMLElement).style, style);

        // Force fill color on child shapes so it overrides original SVG attributes
        if (style.fill) {
          const childShapes = el.querySelectorAll(
            'path, rect, circle, polygon, ellipse',
          );
          if (childShapes.length > 0) {
            childShapes.forEach((child) => {
              (child as HTMLElement).style.fill = style.fill as string;
            });
          } else if (
            ['PATH', 'RECT', 'CIRCLE', 'POLYGON', 'ELLIPSE'].includes(
              el.tagName.toUpperCase(),
            )
          ) {
            (el as HTMLElement).style.fill = style.fill as string;
          }
        }
      }

      // Apply dynamic classes
      if (getItemClass) {
        const className = getItemClass(refId);
        if (className) {
          el.setAttribute('class', className);
        }
      }

      // Add click listener
      if (onItemClick) {
        (el as HTMLElement).style.cursor =
          (el as HTMLElement).style.cursor || 'pointer';
        el.setAttribute('role', 'button');
        el.addEventListener('click', handleClick);
      }
    });

    return () => {
      elements.forEach((el) => {
        el.removeEventListener('click', handleClick);
      });
    };
  }, [svgContent, dataRefAttribute, onItemClick, getItemStyle, getItemClass]);

  if (loading) {
    return (
      <div className="w-full h-64 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-64 flex items-center justify-center bg-destructive/10 text-destructive rounded-xl">
        {error}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-3xl [&>svg]:drop-shadow-2xl"
      dangerouslySetInnerHTML={{ __html: svgContent || '' }}
    />
  );
}
