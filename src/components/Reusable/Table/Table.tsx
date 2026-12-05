/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useEffect, isValidElement } from "react";
import type { MouseEvent, ReactNode } from "react";
import {
  FiMoreVertical,
  FiChevronLeft,
  FiChevronRight,
  FiX,
  FiChevronDown,
} from "react-icons/fi";
import Loader from "../../Shared/Loader/Loader";
import { PiCursorClickLight } from "react-icons/pi";

// ---- Types ----
type TableColumn<T> = {
  key: string;
  label: string;
  className?: string;
  render?: (row: T) => ReactNode;
};

type TableAction<T> = {
  icon: ReactNode | React.ComponentType<any>;
  label: string;
  onClick: (row: T) => void;
  className?: string;
  hidden?: (row: T) => boolean;
};

// New Type for Bulk Actions
export type BulkAction = {
  icon?: ReactNode;
  label: string;
  onClick: (selectedIds: string[], payload?: any) => void;
  className?: string;
  isDropdown?: boolean;
  dropdownOptions?: { label: string; value: string }[];
};

type TableProps<T> = {
  columns: TableColumn<T>[];
  data: T[];
  actions?: TableAction<T>[];
  rowKey: keyof T;
  isLoading?: boolean;
  page?: number;
  onPageChange?: (page: number) => void;
  totalPages: number;
  limit: number;
  setLimit: (limit: number) => void;
  // New Props
  selectable?: boolean;
  bulkActions?: BulkAction[];
};

const renderIcon = (icon: TableAction<any>["icon"]) => {
  if (!icon) return null;
  if (isValidElement(icon)) return icon;
  if (typeof icon === "function") {
    const IconComp = icon as React.ComponentType<any>;
    return <IconComp />;
  }
  return null;
};

function Table<T extends Record<string, any>>({
  columns,
  data,
  actions = [],
  rowKey,
  isLoading,
  page = 1,
  onPageChange,
  totalPages,
  limit,
  setLimit,
  selectable = false,
  bulkActions = [],
}: TableProps<T>) {
  const [openMenu, setOpenMenu] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // New state for the bulk dropdown
  const [openBulkDropdown, setOpenBulkDropdown] = useState<string | null>(null);
  const [bulkDropdownValue, setBulkDropdownValue] = useState<string>("");
  const [bulkError, setBulkError] = useState<boolean>(false);

  const handleBulkActionClick = (action: BulkAction, e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent closing immediately
    if (action.isDropdown) {
      setOpenBulkDropdown((prev) =>
        prev === action.label ? null : action.label,
      );
      setBulkDropdownValue(""); // Reset
      setBulkError(false);
    } else {
      action.onClick(selectedIds);
    }
  };

  const handleBulkDropdownSubmit = (action: BulkAction) => {
    if (!bulkDropdownValue) {
      setBulkError(true);
      return;
    }
    action.onClick(selectedIds, bulkDropdownValue);
    setOpenBulkDropdown(null);
    setSelectedIds([]); // Clear selection after success
  };

  // Clear selection and dropdown when data changes
  useEffect(() => {
    setSelectedIds([]);
    setOpenBulkDropdown(null);
    setBulkDropdownValue("");
    setBulkError(false);
  }, [data, page]);

  // Clear selection when data changes (pagination, filtering, etc.)
  useEffect(() => {
    setSelectedIds([]);
  }, [data, page]);

  const toggleMenu = (event: MouseEvent<HTMLButtonElement>, id: string) => {
    event.stopPropagation();
    const { clientX, clientY } = event;
    setOpenMenu((prev) =>
      prev?.id === id ? null : { id, x: clientX, y: clientY },
    );
  };

  useEffect(() => {
    const handleClickOutside = () => setOpenMenu(null);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // ---- Selection Logic ----
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedIds(data.map((row) => String(row[rowKey])));
    } else {
      setSelectedIds([]);
    }
  };

  const handleSelectRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const isAllSelected = data.length > 0 && selectedIds.length === data.length;
  const isIndeterminate =
    selectedIds.length > 0 && selectedIds.length < data.length;

  // ---- Pagination Logic ----
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= totalPages) {
      onPageChange?.(newPage);
    }
  };

  const handleLimitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLimit(Number(e.target.value));
    onPageChange?.(1);
  };

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;
    if (totalPages <= maxVisible) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (page <= 3) {
        pages.push(1, 2, 3, 4, "...", totalPages);
      } else if (page >= totalPages - 2) {
        pages.push(
          1,
          "...",
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages,
        );
      } else {
        pages.push(1, "...", page - 1, page, page + 1, "...", totalPages);
      }
    }
    return pages;
  };

  const totalCols =
    columns.length + (actions.length > 0 ? 1 : 0) + (selectable ? 1 : 0);

  return (
    <div className="bg-white rounded-lg shadow-sm border border-neutral-98 w-full min-w-0 relative">
      {/* Scrollable Table Area */}
      <div className="w-full overflow-x-auto pb-16">
        {" "}
        {/* pb-16 prevents bottom bar from hiding last row */}
        <table className="w-full min-w-max divide-y divide-neutral-98">
          <thead className="bg-neutral-105">
            <tr>
              {selectable && (
                <th className="px-6 py-3 w-12 text-left">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(input) => {
                      if (input) input.indeterminate = isIndeterminate;
                    }}
                    onChange={handleSelectAll}
                    className="w-4 h-4 cursor-pointer accent-primary-10"
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`px-6 py-3 text-left text-xs font-medium text-neutral-60 uppercase tracking-wider whitespace-nowrap ${col.className || ""}`}
                >
                  {col.label}
                </th>
              ))}
              {actions.length > 0 && (
                <th className="px-6 py-3 text-left text-xs font-medium text-neutral-60 uppercase tracking-wider whitespace-nowrap">
                  Actions
                </th>
              )}
            </tr>
          </thead>

          {isLoading ? (
            <tbody>
              <tr>
                <td colSpan={totalCols} className="p-0">
                  <div className="flex flex-col items-center justify-center py-20 w-full">
                    <Loader />
                  </div>
                </td>
              </tr>
            </tbody>
          ) : (
            <tbody className="bg-white divide-y divide-neutral-98">
              {data?.length > 0 ? (
                data.map((row) => (
                  <tr
                    key={String(row[rowKey])}
                    className={`hover:bg-gray-50 ${selectedIds.includes(String(row[rowKey])) ? "bg-blue-50/50" : ""}`}
                  >
                    {selectable && (
                      <td className="px-6 py-4 whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(String(row[rowKey]))}
                          onChange={() => handleSelectRow(String(row[rowKey]))}
                          className="w-4 h-4 cursor-pointer accent-primary-10"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-6 py-4 text-sm whitespace-nowrap ${col.className || "text-neutral-60"}`}
                      >
                        {col.render ? col.render(row) : row[col.key]}
                      </td>
                    ))}
                    {actions.length > 0 && (
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium relative">
                        <button
                          onClick={(e) => toggleMenu(e, String(row[rowKey]))}
                          className="text-neutral-60 hover:text-gray-700 focus:outline-none p-1 rounded hover:bg-gray-100 cursor-pointer"
                        >
                          <FiMoreVertical className="h-5 w-5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={totalCols}
                    className="px-6 py-10 text-center text-sm text-neutral-60"
                  >
                    No data found.
                  </td>
                </tr>
              )}
            </tbody>
          )}
        </table>
      </div>

      {/* Dropdown for individual actions */}
      {openMenu && (
        <div
          className="fixed z-50 w-50 bg-white rounded-md shadow-lg py-1 border border-neutral-98"
          style={{ top: openMenu.y + 10, left: Math.max(openMenu.x - 180, 8) }}
          onClick={(e) => e.stopPropagation()}
        >
          {actions
            .filter((action) => {
              const row = data.find((r) => String(r[rowKey]) === openMenu.id);
              if (!row) return false;
              if (action.hidden && action.hidden(row)) return false;
              return true;
            })
            .map((action, idx) => (
              <button
                key={idx}
                onClick={() => {
                  const row = data.find(
                    (r) => String(r[rowKey]) === openMenu.id,
                  );
                  if (row) action.onClick(row);
                  setOpenMenu(null);
                }}
                className={`flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left cursor-pointer ${action.className || ""}`}
              >
                {action.icon && (
                  <span className="mr-3">{renderIcon(action.icon)}</span>
                )}
                {action.label}
              </button>
            ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between px-6 py-4 border-t border-neutral-98 gap-4">
          <div className="flex items-center gap-2 text-sm text-neutral-60">
            <span>Show</span>
            <select
              value={limit}
              onChange={handleLimitChange}
              className="border border-neutral-98 rounded-md px-2 py-1 bg-white outline-none focus:border-primary-10 cursor-pointer"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
              <option value={50}>50</option>
            </select>
            <span>entries</span>
          </div>

          <div className="flex items-center gap-1">
            <button
              disabled={page === 1}
              onClick={() => handlePageChange(page - 1)}
              className="p-2 rounded-md hover:bg-neutral-105 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <FiChevronLeft size={16} />
            </button>

            {getPageNumbers().map((p, idx) => (
              <button
                key={idx}
                onClick={() => typeof p === "number" && handlePageChange(p)}
                disabled={p === "..."}
                className={`min-w-8 h-8 flex items-center justify-center rounded-md text-sm transition-colors ${
                  p === page
                    ? "bg-primary-10 text-white font-medium shadow-sm"
                    : p === "..."
                      ? "cursor-default text-neutral-65"
                      : "hover:bg-neutral-105 text-neutral-60 cursor-pointer"
                }`}
              >
                {p}
              </button>
            ))}

            <button
              disabled={page === totalPages || totalPages === 0}
              onClick={() => handlePageChange(page + 1)}
              className="p-2 rounded-md hover:bg-neutral-105 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <FiChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {/* JIRA-Style Floating Bulk Action Bar */}
      {/* JIRA-Style Floating Bulk Action Bar */}
      {selectable && selectedIds.length > 0 && bulkActions.length > 0 && (
        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
          {/* NEW: The Dropdown Modal */}
          {openBulkDropdown && (
            <div className="absolute bottom-full mb-3 left-1/2 -translate-x-1/2 w-72 bg-neutral-900 border border-neutral-700 rounded-lg shadow-2xl p-4 text-white animate-in slide-in-from-bottom-2">
              <h3 className="font-semibold text-sm mb-3">
                {bulkActions.find((a) => a.label === openBulkDropdown)?.label}
              </h3>

              <div className="relative">
                <select
                  value={bulkDropdownValue}
                  onChange={(e) => {
                    setBulkDropdownValue(e.target.value);
                    setBulkError(false);
                  }}
                  className={`w-full bg-neutral-800 border ${
                    bulkError ? "border-red-500" : "border-neutral-600"
                  } text-white text-sm rounded px-3 py-2 outline-none appearance-none cursor-pointer focus:border-primary-500`}
                >
                  <option value="" disabled className="text-white">
                    Select status
                  </option>
                  {bulkActions
                    .find((a) => a.label === openBulkDropdown)
                    ?.dropdownOptions?.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                </select>
                <FiChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 pointer-events-none" />
              </div>

              {bulkError && (
                <p className="text-red-400 text-xs mt-2 flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block"></span>
                  This field is required
                </p>
              )}

              <div className="flex justify-end gap-2 mt-4">
                <button
                  onClick={() => setOpenBulkDropdown(null)}
                  className="px-3 py-1.5 text-sm bg-neutral-800 hover:bg-neutral-700 rounded text-neutral-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() =>
                    handleBulkDropdownSubmit(
                      bulkActions.find((a) => a.label === openBulkDropdown)!,
                    )
                  }
                  className={`px-3 py-1.5 text-sm rounded font-medium transition-colors ${
                    bulkDropdownValue
                      ? "bg-primary-10 text-white"
                      : "bg-neutral-700 text-neutral-400 cursor-not-allowed"
                  }`}
                >
                  Submit
                </button>
              </div>
            </div>
          )}

          {/* The Bottom Bar */}
          <div className="bg-neutral-800 text-white rounded-md shadow-2xl flex flex-col sm:flex-row items-center justify-center px-4 py-2.5 gap-3 sm:gap-4 border border-neutral-700 relative w-max max-w-[95vw]">
            {/* 1. Selected Count & Select All Wrapper */}
            <div className="flex items-center justify-between w-full sm:w-auto gap-4 border-b sm:border-b-0 sm:border-r border-neutral-600 pb-2 sm:pb-0 sm:pr-4">
              {/* Count */}
              <div className="flex items-center gap-2">
                <span className="bg-neutral-600 text-xs font-semibold px-2 py-1 rounded-sm">
                  {selectedIds.length}
                </span>
                <span className="text-sm font-medium whitespace-nowrap">
                  selected
                </span>
              </div>

              {/* Select All Toggle (Visible on mobile inside this wrapper, and on desktop) */}
              <button
                onClick={() => {
                  if (isAllSelected) {
                    setSelectedIds([]);
                  } else {
                    setSelectedIds(data.map((row) => String(row[rowKey])));
                  }
                }}
                className="text-sm font-medium text-neutral-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1.5 sm:gap-2"
              >
                <PiCursorClickLight size={16} className="text-white" />
                <span className="whitespace-nowrap">
                  {isAllSelected ? "Deselect all" : "Select all"}
                </span>
              </button>
            </div>

            {/* 2. Bulk Actions (Dropdowns/Buttons) */}
            {/* Added flex-wrap so multiple actions stack if needed */}
            <div className="flex flex-wrap items-center justify-center gap-1 w-full sm:w-auto">
              {bulkActions.map((action, idx) => (
                <button
                  key={idx}
                  onClick={(e) => handleBulkActionClick(action, e)}
                  className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded hover:bg-neutral-700 transition-colors cursor-pointer ${
                    openBulkDropdown === action.label ? "bg-neutral-700" : ""
                  } ${action.className || "text-neutral-200"}`}
                >
                  {action.icon && (
                    <span className="shrink-0">{action.icon}</span>
                  )}
                  <span className="whitespace-nowrap">{action.label}</span>
                  {action.isDropdown && (
                    <FiChevronDown
                      size={14}
                      className="ml-1 opacity-70 shrink-0"
                    />
                  )}
                </button>
              ))}
            </div>

            {/* 3. Close Button */}
            {/* On mobile, we position it absolute to the top right; on desktop, inline */}
            <div className="absolute top-2 right-2 sm:static sm:border-l sm:border-neutral-600 sm:pl-3 sm:ml-1">
              <button
                onClick={() => {
                  setSelectedIds([]);
                  setOpenBulkDropdown(null);
                }}
                className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-700 rounded transition-colors cursor-pointer"
              >
                <FiX size={18} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Table;
