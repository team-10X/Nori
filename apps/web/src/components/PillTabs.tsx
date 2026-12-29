'use client';

import Link from 'next/link';
import {
  useEffect,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from 'react';
import * as styles from './PillTabs.css';

type Tab<K extends string> = { key: K; label: string };

type Props<K extends string> = {
  // 탭 묶음의 이름(화면 낭독기용)
  label: string;
  selected: K;
} & (
  | {
      // 버튼형: 같은 화면에서 내용만 바뀐다. id는 PillTabPanel과 이어 준다.
      id: string;
      tabs: Tab<K>[];
      onChange: (key: K) => void;
    }
  | {
      // 링크형: 탭마다 주소가 있다.
      tabs: (Tab<K> & { href: string })[];
      onChange?: undefined;
    }
);

const tabId = (id: string, key: string) => `${id}-tab-${key}`;
const panelId = (id: string, key: string) => `${id}-panel-${key}`;

// 화살표·Home·End로 옮겨 갈 탭의 순서. 해당하는 키가 아니면 null.
function nextIndex(key: string, index: number, count: number) {
  if (key === 'ArrowRight') return (index + 1) % count;
  if (key === 'ArrowLeft') return (index - 1 + count) % count;
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

// 고른 탭이 옆으로 가려져 있으면 보이는 곳까지만 민다.
function useSelectedInView(selectedIndex: number) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const list = ref.current;
    const tab = list?.children[selectedIndex];
    if (!list || !(tab instanceof HTMLElement)) return;
    const start = tab.offsetLeft - 6;
    const end = tab.offsetLeft + tab.offsetWidth + 6 - list.clientWidth;
    if (list.scrollLeft > start) list.scrollLeft = start;
    else if (list.scrollLeft < end) list.scrollLeft = end;
  }, [selectedIndex]);
  return ref;
}

// 알약 모양 탭. onChange를 주면 버튼형, tabs에 href를 주면 링크형이다.
export function PillTabs<K extends string>(props: Props<K>) {
  const { label, selected, tabs } = props;
  const listRef = useSelectedInView(
    tabs.findIndex((tab) => tab.key === selected),
  );

  const move = (event: KeyboardEvent, index: number) => {
    const next = nextIndex(event.key, index, tabs.length);
    if (next === null) return null;
    event.preventDefault();
    listRef.current?.querySelectorAll<HTMLElement>('a, button')[next]?.focus();
    return next;
  };

  // 주소가 바뀌는 링크는 탭이 아니라 이동이므로 nav와 aria-current로 알린다.
  if (props.onChange === undefined) {
    return (
      <nav ref={listRef} className={styles.list} aria-label={label}>
        {props.tabs.map((tab, index) => (
          <Link
            key={tab.key}
            href={tab.href}
            scroll={false}
            className={styles.tab}
            aria-current={tab.key === selected ? 'page' : undefined}
            onKeyDown={(event) => move(event, index)}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    );
  }

  const { id, onChange } = props;
  return (
    <div
      ref={listRef as Ref<HTMLDivElement>}
      className={styles.list}
      role="tablist"
      aria-label={label}
    >
      {props.tabs.map((tab, index) => {
        const active = tab.key === selected;
        return (
          <button
            key={tab.key}
            id={tabId(id, tab.key)}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={active}
            aria-controls={active ? panelId(id, tab.key) : undefined}
            // Tab 키로는 고른 탭에만 들어오고, 나머지는 화살표로 옮긴다.
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab.key)}
            onKeyDown={(event) => {
              const next = move(event, index);
              const target = next === null ? undefined : props.tabs[next];
              if (target) onChange(target.key);
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

// 버튼형 탭이 바꾸는 내용. id와 selected는 PillTabs에 준 것과 같은 값을 쓴다.
export function PillTabPanel({
  id,
  selected,
  children,
}: {
  id: string;
  selected: string;
  children: ReactNode;
}) {
  return (
    <div
      id={panelId(id, selected)}
      role="tabpanel"
      aria-labelledby={tabId(id, selected)}
    >
      {children}
    </div>
  );
}
