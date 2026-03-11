'use client';

import { useRef, useEffect, useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import type { Port } from '@/types/port';
import { getContinent, CONTINENT_OPTIONS, type ContinentCode } from '@/lib/continents';

const DROPDOWN_Z_INDEX = 9999;
const DROPDOWN_MAX_HEIGHT = 360;

function matchPort(port: Port, q: string): boolean {
  if (!q.trim()) return true;
  const lower = q.trim().toLowerCase();
  return (
    port.name_zh.toLowerCase().includes(lower) ||
    port.name_en.toLowerCase().includes(lower) ||
    port.country.toLowerCase().includes(lower)
  );
}

function portInContinent(port: Port, continent: ContinentCode): boolean {
  if (continent === 'all') return true;
  return getContinent(port.country) === continent;
}

type PortSelectProps = {
  ports: Port[];
  value: string | null;
  onChange: (portId: string | null) => void;
  placeholder?: string;
  className?: string;
};

export default function PortSelect({
  ports,
  value,
  onChange,
  placeholder = '搜索或选择港口',
  className = '',
}: PortSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [continent, setContinent] = useState<ContinentCode>('all');
  const [highlightIndex, setHighlightIndex] = useState(0);
  const [dropdownRect, setDropdownRect] = useState<{ top: number; left: number; width: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedPort = value ? ports.find((p) => p.id === value) ?? null : null;

  const suggestions = useMemo(() => {
    const byContinent = ports.filter((p) => portInContinent(p, continent));
    const byQuery = byContinent.filter((p) => matchPort(p, query));
    return [...byQuery].sort((a, b) => a.name_en.localeCompare(b.name_en, 'en'));
  }, [ports, continent, query]);

  const showList = open;

  useEffect(() => {
    if (showList) setHighlightIndex(0);
  }, [showList, query, continent]);

  useEffect(() => {
    if (!showList || !inputRef.current) {
      setDropdownRect(null);
      return;
    }
    const updateRect = () => {
      if (!inputRef.current) return;
      const rect = inputRef.current.getBoundingClientRect();
      setDropdownRect({
        top: rect.bottom + 4,
        left: rect.left,
        width: Math.max(rect.width, 240),
      });
    };
    updateRect();
    const ro = new ResizeObserver(updateRect);
    ro.observe(inputRef.current);
    window.addEventListener('scroll', updateRect, true);
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', updateRect, true);
    };
  }, [showList]);

  useEffect(() => {
    if (!showList) return;
    const el = listRef.current;
    if (!el) return;
    const item = el.children[highlightIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [showList, highlightIndex]);

  const handleSelect = (port: Port) => {
    onChange(port.id);
    setQuery('');
    setOpen(false);
    inputRef.current?.blur();
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(null);
    setQuery('');
    setOpen(true);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showList) {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === 'ArrowDown' || e.key === ' ') setOpen(true);
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightIndex((i) =>
          suggestions.length === 0 ? 0 : Math.min(i + 1, suggestions.length - 1)
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightIndex((i) => (suggestions.length === 0 ? 0 : Math.max(i - 1, 0)));
        break;
      case 'Enter':
        e.preventDefault();
        if (suggestions[highlightIndex]) handleSelect(suggestions[highlightIndex]);
        break;
      case 'Escape':
        e.preventDefault();
        setOpen(false);
        inputRef.current?.blur();
        break;
      default:
        break;
    }
  };

  const displayValue = open && query ? query : selectedPort ? `${selectedPort.name_zh} · ${selectedPort.name_en}` : '';

  return (
    <div
      className={`relative rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-lg min-w-0 max-w-[340px] min-h-[52px] flex items-center ${className}`}
      role="combobox"
      aria-expanded={open}
      aria-haspopup="listbox"
      aria-controls="port-select-list"
      aria-label="搜索或选择港口"
    >
      <div className="flex items-center gap-2 pl-2 pr-2 py-2">
        <select
          value={continent}
          onChange={(e) => setContinent(e.target.value as ContinentCode)}
          onMouseDown={(e) => e.stopPropagation()}
          className="shrink-0 h-8 pl-2 pr-6 py-1 text-xs rounded-lg border border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 outline-none cursor-pointer focus:ring-1 focus:ring-zinc-400 dark:focus:ring-zinc-500"
          aria-label="按大洲筛选"
          title="按大洲筛选"
        >
          {CONTINENT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.labelZh}
            </option>
          ))}
        </select>
        <input
          ref={inputRef}
          type="text"
          value={displayValue}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className="flex-1 min-w-0 bg-transparent text-sm text-zinc-800 dark:text-zinc-200 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 outline-none"
          aria-autocomplete="list"
          aria-activedescendant={suggestions[highlightIndex] ? `port-option-${suggestions[highlightIndex].id}` : undefined}
        />
        {selectedPort ? (
          <button
            type="button"
            onClick={handleClear}
            className="shrink-0 p-1 rounded-md text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 transition-colors"
            aria-label="清除选择"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        ) : (
          <span className="shrink-0 text-zinc-400 pointer-events-none" aria-hidden>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </span>
        )}
      </div>
      {showList &&
        dropdownRect &&
        typeof document !== 'undefined' &&
        createPortal(
          <ul
            ref={listRef}
            id="port-select-list"
            role="listbox"
            style={{
              position: 'fixed',
              top: dropdownRect.top,
              left: dropdownRect.left,
              width: dropdownRect.width,
              maxHeight: DROPDOWN_MAX_HEIGHT,
              zIndex: DROPDOWN_Z_INDEX,
            }}
            className="overflow-y-auto rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 shadow-xl py-1"
          >
            {suggestions.length === 0 ? (
              <li className="px-3 py-2 text-sm text-zinc-500 dark:text-zinc-400" role="option">
                无匹配港口
              </li>
            ) : (
              suggestions.map((port, i) => (
                <li
                  key={port.id}
                  id={`port-option-${port.id}`}
                  role="option"
                  aria-selected={value === port.id}
                  className={`px-3 py-2 text-sm cursor-pointer transition-colors ${
                    i === highlightIndex
                      ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'
                  }`}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelect(port);
                  }}
                  onMouseEnter={() => setHighlightIndex(i)}
                >
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">{port.name_zh}</span>
                  <span className="text-zinc-500 dark:text-zinc-400 ml-1.5">{port.name_en}</span>
                  <span className="text-zinc-400 dark:text-zinc-500 text-xs ml-1.5">· {port.country}</span>
                </li>
              ))
            )}
          </ul>,
          document.body
        )}
    </div>
  );
}
