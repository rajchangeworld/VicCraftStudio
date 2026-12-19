import { useCallback, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { img } from '../lib/utils';

/** Full-screen image viewer with keyboard, swipe and thumbnail navigation. */
export default function Lightbox({ images, index, onClose, onIndex }) {
  const open = index !== null && index !== undefined && images?.length;
  const touch = useRef(null);
  const closeBtn = useRef(null);

  const go = useCallback(
    (d) => onIndex((index + d + images.length) % images.length),
    [index, images, onIndex]
  );

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    closeBtn.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, go, onClose]);

  if (typeof document === 'undefined') return null;
  const current = open ? images[index] : null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Image viewer"
          className="fixed inset-0 z-[100] flex flex-col bg-black/95"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <div className="flex items-center justify-between px-5 py-4 text-sm text-mute">
            <span className="tabular-nums">
              {index + 1} / {images.length}
              {current?.caption ? <span className="ml-4 text-white">{current.caption}</span> : null}
            </span>
            <button ref={closeBtn} onClick={onClose} className="grid h-10 w-10 place-items-center border border-line text-white hover:border-white" aria-label="Close viewer">
              <X size={18} />
            </button>
          </div>

          <div className="relative flex flex-1 items-center justify-center px-4 md:px-20">
            <AnimatePresence mode="wait">
              <motion.img
                key={current.url}
                src={img(current.url, 2400)}
                alt={current.caption || ''}
                className="max-h-[78vh] max-w-full object-contain"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              />
            </AnimatePresence>
            {images.length > 1 && (
              <>
                <button onClick={() => go(-1)} className="absolute left-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center border border-line bg-black/40 text-white hover:border-white md:grid" aria-label="Previous image">
                  <ChevronLeft />
                </button>
                <button onClick={() => go(1)} className="absolute right-3 top-1/2 hidden h-12 w-12 -translate-y-1/2 place-items-center border border-line bg-black/40 text-white hover:border-white md:grid" aria-label="Next image">
                  <ChevronRight />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto px-5 py-4">
              {images.map((im, i) => (
                <button
                  key={im.url + i}
                  onClick={() => onIndex(i)}
                  className={`h-14 w-20 shrink-0 overflow-hidden border ${i === index ? 'border-brand-light' : 'border-transparent opacity-50 hover:opacity-100'}`}
                  aria-label={`Show image ${i + 1}`}
                >
                  <img src={img(im.url, 200)} alt="" className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
