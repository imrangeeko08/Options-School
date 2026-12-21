'use client';

import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faGear,
  faGripVertical,
  faPlus,
  faRotateRight,
  faTrash,
} from '@fortawesome/free-solid-svg-icons';

export default function ManageColumnsMenu({ allColumns, visibleIds, onChange, onReset }) {
  const [open, setOpen] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    function handleOutsideClick(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const columnMap = new Map(allColumns.map((col) => [col.id, col]));
  const activeColumns = visibleIds.map((id) => columnMap.get(id)).filter(Boolean);
  const hiddenColumns = allColumns.filter((col) => !visibleIds.includes(col.id));

  function handleHide(id) {
    if (visibleIds.length <= 1) return;
    onChange(visibleIds.filter((colId) => colId !== id));
  }

  function handleAdd(id) {
    if (visibleIds.includes(id)) return;
    onChange([...visibleIds, id]);
  }

  function handleDrop(targetId) {
    if (!draggedId || draggedId === targetId) return;
    const fromIndex = visibleIds.indexOf(draggedId);
    const toIndex = visibleIds.indexOf(targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const next = [...visibleIds];
    next.splice(fromIndex, 1);
    next.splice(toIndex, 0, draggedId);
    onChange(next);
    setDraggedId(null);
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-expanded={open}
        aria-label="Manage columns"
        className={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition ${
          open
            ? 'border-[#006e60] bg-[#e3f6ef] text-[#006e60]'
            : 'border-[#bce5d8] bg-[#f5fbf9] text-[#006e60] hover:bg-[#e3f6ef]'
        }`}
        onClick={() => setOpen((value) => !value)}
        title="Manage columns"
        type="button"
      >
        <FontAwesomeIcon className="h-4 w-4" icon={faGear} />
      </button>

      {open && (
        <>
          <div
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-[#132c39]/40 sm:hidden"
            onClick={() => setOpen(false)}
          />
          <div
            aria-label="Manage columns"
            className="fixed inset-x-4 top-20 z-50 mx-auto flex max-h-[70vh] max-w-sm flex-col rounded-xl border border-[#d9e2e6] bg-white shadow-xl shadow-slate-900/15 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mx-0 sm:mt-2 sm:max-h-none sm:w-72"
            role="dialog"
          >
            <div className="flex items-center justify-between border-b border-[#d9e2e6] px-3.5 py-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#132c39]">Manage columns</span>
              <button
                aria-label="Reset columns to default"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#d9e2e6] text-[#526974] transition hover:bg-[#f3f6f7] hover:text-[#132c39]"
                onClick={onReset}
                title="Reset to default"
                type="button"
              >
                <FontAwesomeIcon className="h-3 w-3" icon={faRotateRight} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-2 sm:max-h-[260px]">
              <ul className="space-y-0.5">
                {activeColumns.map((col) => (
                  <li
                    key={col.id}
                    draggable
                    onDragStart={() => setDraggedId(col.id)}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={() => handleDrop(col.id)}
                    onDragEnd={() => setDraggedId(null)}
                    className={`flex items-center justify-between rounded-md px-2 py-1.5 text-[13px] transition ${
                      draggedId === col.id ? 'bg-[#e3f6ef] opacity-60' : 'hover:bg-[#f3f6f7]'
                    }`}
                  >
                    <span className="flex cursor-grab items-center gap-2.5 font-medium text-[#132c39] active:cursor-grabbing">
                      <FontAwesomeIcon className="h-3 w-3 shrink-0 text-[#7c929c]" icon={faGripVertical} />
                      {col.label}
                    </span>
                    <button
                      aria-label={`Hide ${col.label}`}
                      className="rounded p-1 text-[#7c929c] transition hover:bg-[#fff1ed] hover:text-[#a43118] disabled:opacity-30"
                      disabled={visibleIds.length <= 1}
                      onClick={() => handleHide(col.id)}
                      type="button"
                    >
                      <FontAwesomeIcon className="h-3 w-3" icon={faTrash} />
                    </button>
                  </li>
                ))}
              </ul>

              {hiddenColumns.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-[#eaf0f2] pt-2">
                  {hiddenColumns.map((col) => (
                    <button
                      key={col.id}
                      className="flex w-full items-center justify-between rounded-md border border-[#d9e2e6] bg-[#fafcfd] px-2.5 py-1.5 text-left text-[13px] font-medium text-[#132c39] transition hover:border-[#bce5d8] hover:bg-[#f5fbf9]"
                      onClick={() => handleAdd(col.id)}
                      type="button"
                    >
                      <span>{col.label}</span>
                      <FontAwesomeIcon className="h-3 w-3 text-[#006e60]" icon={faPlus} />
                    </button>
                  ))}
                </div>
              )}
            </div>

          <p className="border-t border-[#d9e2e6] px-3.5 py-2 text-center text-[11px] italic text-[#526974]">
            Drag to reorder · + to show · Trash to hide
          </p>
        </div>
        </>
      )}
    </div>
  );
}
