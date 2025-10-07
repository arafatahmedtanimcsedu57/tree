import type { ReactNode } from "react";
// Icon component gives the search field a consistent visual affordance.
import { Search } from "lucide-react";

// Toolbar props capture the state and event callbacks supplied by the parent chart.
type ChartToolbarProps = {
  query: string;
  onQueryChange: (value: string) => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onReset: () => void;
  classNames: {
    root: string;
    searchWrapper: string;
    searchInput: string;
    searchIcon: string;
    controls: string;
    button: string;
    zoomValue: string;
  };
  showSearch: boolean;
  showZoomControls: boolean;
  showReset: boolean;
  labels: {
    searchPlaceholder: string;
    zoomIn: string;
    zoomOut: string;
    reset: string;
  };
  searchIcon?: ReactNode;
};

// ChartToolbar renders search and zoom controls in a single horizontal bar.
export function ChartToolbar({
  query,
  onQueryChange,
  zoom,
  onZoomIn,
  onZoomOut,
  onReset,
  classNames,
  showSearch,
  showZoomControls,
  showReset,
  labels,
  searchIcon,
}: ChartToolbarProps) {
  if (!showSearch && !showZoomControls && !showReset) return null;

  const effectiveSearchIcon =
    searchIcon !== undefined ? (
      searchIcon
    ) : (
      <Search className={classNames.searchIcon} />
    );

  return (
    <div className={classNames.root}>
      {showSearch && (
        <div className={classNames.searchWrapper}>
          {effectiveSearchIcon}
          <input
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={labels.searchPlaceholder}
            className={classNames.searchInput}
          />
        </div>
      )}
      {(showZoomControls || showReset) && (
        <div className={classNames.controls}>
          {showZoomControls && (
            <>
              <button onClick={onZoomOut} className={classNames.button}>
                {labels.zoomOut}
              </button>
              <span className={classNames.zoomValue}>
                {Math.round(zoom * 100)}%
              </span>
              <button onClick={onZoomIn} className={classNames.button}>
                {labels.zoomIn}
              </button>
            </>
          )}
          {showReset && (
            <button onClick={onReset} className={classNames.button}>
              {labels.reset}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
