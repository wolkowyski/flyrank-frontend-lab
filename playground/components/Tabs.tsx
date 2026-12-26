import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/*
  Tabs, built against the WAI-ARIA Authoring Practices "Tabs" pattern with automatic activation:
  https://www.w3.org/WAI/ARIA/apg/patterns/tabs/

  - role="tablist" > role="tab", each tab controls one role="tabpanel" that is labelled by it.
  - Roving tabindex: only the selected tab is in the Tab order (tabindex 0, the rest -1), so Tab
    goes from the tab list straight into the panel.
  - Left and Right arrows move to the previous or next tab and wrap around; Home and End jump to
    the first and last. Moving focus also selects (automatic activation), which suits panels that
    render instantly.
  - The panel itself is focusable (tabindex 0) because its content may not start with a control.
*/

export interface TabItem {
  id: string;
  label: string;
  content: ReactNode;
}

export interface TabsProps {
  label: string;
  items: TabItem[];
  defaultId?: string;
}

export function Tabs({ label, items, defaultId }: TabsProps) {
  const [selected, setSelected] = useState(defaultId ?? items[0]?.id);
  const base = useId();
  const tabs = useRef(new Map<string, HTMLButtonElement>());
  const tabId = (id: string) => `${base}-tab-${id}`;
  const panelId = (id: string) => `${base}-panel-${id}`;

  function select(index: number) {
    const item = items[(index + items.length) % items.length];
    if (!item) return;
    setSelected(item.id);
    tabs.current.get(item.id)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    // Alt+Left is the browser's Back, and other combinations belong to it or to a screen reader.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const current = items.findIndex((item) => item.id === selected);
    const moves: Record<string, number> = {
      ArrowRight: current + 1,
      ArrowLeft: current - 1,
      Home: 0,
      End: items.length - 1,
    };
    const target = moves[event.key];
    if (target === undefined) return;
    event.preventDefault(); // Home and End would otherwise scroll the page
    select(target);
  }

  return (
    <div className="tabs">
      <div role="tablist" aria-label={label} className="tab-list">
        {items.map((item) => {
          const isSelected = item.id === selected;
          return (
            <button
              key={item.id}
              ref={(element) => {
                if (element) tabs.current.set(item.id, element);
                else tabs.current.delete(item.id);
              }}
              type="button"
              role="tab"
              id={tabId(item.id)}
              aria-selected={isSelected}
              aria-controls={panelId(item.id)}
              tabIndex={isSelected ? 0 : -1}
              className="tab"
              onClick={() => setSelected(item.id)}
              onKeyDown={onKeyDown}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={panelId(item.id)}
          aria-labelledby={tabId(item.id)}
          tabIndex={0}
          hidden={item.id !== selected}
          className="tab-panel"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
