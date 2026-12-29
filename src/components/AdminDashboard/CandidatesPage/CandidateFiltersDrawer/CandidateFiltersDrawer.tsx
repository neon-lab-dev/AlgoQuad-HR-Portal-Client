/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from "react";
import { FiX, FiFilter, FiRotateCcw, FiSearch } from "react-icons/fi";
import Button from "../../../Reusable/Button/Button";

const STATUS_OPTIONS = [
  "New",
  "Screening",
  "Interview",
  "Selected",
  "Rejected",
  "Hired",
];

const RATING_OPTIONS = [
  { label: "Any Rating", value: "all" },
  { label: "Top Rated (≥ 8)", value: "topRated" },
  { label: "Strong (≥ 5)", value: "strong" },
  { label: "Average (≥ 3)", value: "average" },
  { label: "Perfect (10 only)", value: "perfect" },
];

export interface CandidateFilterValues {
  keyword: string;
  domainExpertise: string;
  topSkills: string;
  status: string;
  rating: string;
}

interface CandidateFiltersDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  filters: CandidateFilterValues;
  onApply: (filters: CandidateFilterValues) => void;
  onClear: () => void;
}

const DEFAULT_FILTERS: CandidateFilterValues = {
  keyword: "",
  domainExpertise: "",
  topSkills: "",
  status: "all",
  rating: "all",
};

const CandidateFiltersDrawer = ({
  isOpen,
  onClose,
  filters,
  onApply,
  onClear,
}: CandidateFiltersDrawerProps) => {
  const [localFilters, setLocalFilters] =
    useState<CandidateFilterValues>(filters);

  // Sync local state whenever drawer opens or external filters change
  useEffect(() => {
    if (isOpen) {
      setLocalFilters(filters);
    }
  }, [isOpen, filters]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleChange = (key: keyof CandidateFilterValues, value: string) => {
    setLocalFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleApply = () => {
    onApply(localFilters);
    onClose();
  };

  const handleClear = () => {
    setLocalFilters(DEFAULT_FILTERS);
    onClear();
  };

  const activeCount = [
    localFilters.keyword.trim() !== "",
    localFilters.domainExpertise.trim() !== "",
    localFilters.topSkills.trim() !== "",
    localFilters.status !== "all",
    localFilters.rating !== "all",
  ].filter(Boolean).length;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          isOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className={`fixed top-0 right-0 h-full w-full sm:w-[400px] bg-white border-l border-gray-200 z-50 shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <FiFilter className="text-primary-10" size={20} />
            <h2 className="text-lg font-bold text-neutral-40">Filters</h2>
            {activeCount > 0 && (
              <span className="ml-1 px-2 py-0.5 text-xs font-semibold bg-primary-10 text-white rounded-full">
                {activeCount}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-65 hover:bg-gray-100 hover:text-neutral-40 transition"
            aria-label="Close filters"
          >
            <FiX size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Keyword Search */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-neutral-40">
              Search Candidate
            </label>
            <div className="relative">
              <FiSearch
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-65"
                size={16}
              />
              <input
                type="text"
                value={localFilters.keyword}
                onChange={(e) => handleChange("keyword", e.target.value)}
                placeholder="Name, email or phone..."
                className="w-full py-2.5 pl-9 pr-3 border border-gray-300 bg-white rounded-lg focus:ring-1 focus:ring-primary-10 focus:outline-none text-sm text-neutral-40 placeholder:text-neutral-65"
              />
            </div>
          </div>

          {/* Domain Expertise */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-neutral-40">
              Domain Expertise
            </label>
            <input
              type="text"
              value={localFilters.domainExpertise}
              onChange={(e) => handleChange("domainExpertise", e.target.value)}
              placeholder="e.g. QA Tester Mobile App, Banking"
              className="w-full py-2.5 px-3 border border-gray-300 bg-white rounded-lg focus:ring-1 focus:ring-primary-10 focus:outline-none text-sm text-neutral-40 placeholder:text-neutral-65"
            />
          </div>

          {/* Top Skills */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-neutral-40">
              Top Skills
            </label>
            <input
              type="text"
              value={localFilters.topSkills}
              onChange={(e) => handleChange("topSkills", e.target.value)}
              placeholder="e.g. Selenium, Appium, Java"
              className="w-full py-2.5 px-3 border border-gray-300 bg-white rounded-lg focus:ring-1 focus:ring-primary-10 focus:outline-none text-sm text-neutral-40 placeholder:text-neutral-65"
            />
            <p className="text-xs text-neutral-65">
              Separate multiple skills with commas
            </p>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-neutral-40">
              Status
            </label>
            <select
              value={localFilters.status}
              onChange={(e) => handleChange("status", e.target.value)}
              className="w-full py-2.5 px-3 border border-gray-300 bg-white rounded-lg focus:ring-1 focus:ring-primary-10 focus:outline-none text-sm text-neutral-40 cursor-pointer"
            >
              <option value="all">All Status</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Rating */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-neutral-40">
              Resume Rating
            </label>
            <select
              value={localFilters.rating}
              onChange={(e) => handleChange("rating", e.target.value)}
              className="w-full py-2.5 px-3 border border-gray-300 bg-white rounded-lg focus:ring-1 focus:ring-primary-10 focus:outline-none text-sm text-neutral-40 cursor-pointer"
            >
              {RATING_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-gray-300 text-neutral-40 hover:bg-gray-100 transition text-sm font-medium w-1/2"
          >
            <FiRotateCcw size={16} />
            Clear All
          </button>
          <Button
            variant="primary"
            onClick={handleApply}
            label="Apply Filters"
            classNames="w-1/2 py-2.5 px-4 flex items-center justify-center gap-2"
          />
        </div>
      </aside>
    </>
  );
};

export default CandidateFiltersDrawer;