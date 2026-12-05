/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { FiFileText, FiUsers } from "react-icons/fi";
import { BiSpreadsheet } from "react-icons/bi";
import { RxCrossCircled } from "react-icons/rx";
import jsPDF from "jspdf";
import * as XLSX from "xlsx";
import html2canvas from "html2canvas";
import toast from "react-hot-toast";

import Button from "../../../Reusable/Button/Button";
import TextInput from "../../../Reusable/TextInput/TextInput";
import { useGetTimesheetOfAnEmployeeQuery } from "../../../../redux/Features/Timesheet/timesheetApi";

interface DownloadReportModalProps {
  isModalOpen: boolean;
  setIsModalOpen: (value: boolean) => void;
  employeeId?: string;
  reportFor: "individual" | "all";
  currentMonth: Date;
}

interface FormValues {
  dateFrom: string;
  dateTo: string;
}

type ExportFormat = "excel" | "pdf";

// Helper to generate date array
const getDatesBetween = (start: string, end: string) => {
  const dates: string[] = [];
  const current = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);

  while (current <= last) {
    dates.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return dates;
};

const DownloadReportModal = ({
  isModalOpen,
  setIsModalOpen,
  employeeId,
  reportFor,
  currentMonth,
}: DownloadReportModalProps) => {
  const [exportFormat, setExportFormat] = useState<ExportFormat>("excel");
  const [isExporting, setIsExporting] = useState(false);

  const printRef = useRef<HTMLDivElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>();

  const dateFrom = watch("dateFrom");
  const dateTo = watch("dateTo");

  // Fetch data for BOTH individual and all
  const { data: timesheetData } =
    useGetTimesheetOfAnEmployeeQuery(
      {
        scope: reportFor,
        id: employeeId as string,
        month: currentMonth.getMonth() + 1,
        year: currentMonth.getFullYear(),
        dateFrom,
        dateTo,
      },
      {
        skip:
          !dateFrom || !dateTo || (reportFor === "individual" && !employeeId),
      },
    );

  const rawTimesheet = timesheetData?.data || [];

  // Group data by employee & safely extract dates
  const groupedData = rawTimesheet.reduce((acc: any, item: any) => {
    // 1. Check if the API returned Employee records (with nested `timesheets`) or flat Timesheet records
    const isEmployeeRecord = Array.isArray(item.timesheets);

    // 2. Determine the User and Employee Info
    const user = item.userId || {};
    const empInfo = isEmployeeRecord
      ? item
      : item.employeeInfo || item.userId || {};
    const empId = empInfo._id || user._id || "unknown";

    if (!acc[empId]) {
      acc[empId] = {
        employeeInfo: {
          ...empInfo,
          name: user.name || empInfo.name || "N/A",
          email: user.email || empInfo.email || "N/A",
          _id: empId,
        },
        entries: [],
      };
    }

    // 3. Extract the entries safely
    if (isEmployeeRecord) {
      // If it's an Employee record, push the nested timesheets
      acc[empId].entries.push(...item.timesheets);
    } else {
      // If it's a flat Timesheet record, push it directly
      acc[empId].entries.push(item);
    }

    return acc;
  }, {});

  const employeesData = Object.values(groupedData) as any[];

  const closeModal = () => {
    setIsModalOpen(false);
    reset();
    clearErrors();
    setExportFormat("excel");
  };

  const validateDateRange = (start: string, end: string) => {
    if (end < start) {
      setError("dateTo", {
        type: "manual",
        message: "End date cannot be earlier than start date",
      });
      return false;
    }
    clearErrors("dateTo");
    return true;
  };

  // ---------------------------------------------------------
  // EXCEL EXPORT (Handles both individual and all)
  // ---------------------------------------------------------
  const exportExcel = (startDate: string, endDate: string) => {
    if (!rawTimesheet.length) return;

    const dates = getDatesBetween(startDate, endDate);

    // Map rows for every employee
    const rows = employeesData.map((empData: any) => {
      const info = empData.employeeInfo;
      const entryMap = new Map(
        empData.entries
          .filter((entry: any) => entry && entry.date) // <-- ADD THIS FILTER
          .map((entry: any) => [
            new Date(entry.date).toISOString().slice(0, 10),
            Number(entry.hours || 0),
          ]),
      );

      const dailyHours = dates.reduce<Record<string, number>>((acc, date) => {
        acc[date] = Number(entryMap.get(date) ?? 0);
        return acc;
      }, {});

      const totalHours = Object.values(dailyHours).reduce(
        (sum, h) => sum + h,
        0,
      );

      return {
        "Employee Name": info?.name || "N/A",
        "Employee ID": info?.employeeId || "N/A",
        "Department": info?.department || "N/A",
        "Designation": info?.designation || "N/A",
        Email: info?.email || "N/A",
        ...dailyHours,
        "Total Hours": totalHours,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Set column widths
    worksheet["!cols"] = [
      { wch: 24 }, // Name
      { wch: 24 }, // ID
      { wch: 28 }, // Email
      ...dates.map(() => ({ wch: 12 })), // Dates
      { wch: 15 }, // Total
    ];

    // Force left alignment for dates and numbers
    for (const cellAddress in worksheet) {
      if (cellAddress.startsWith("!")) continue;
      const colLetter = cellAddress.replace(/[0-9]/g, "");
      let colIndex = 0;
      for (let i = 0; i < colLetter.length; i++) {
        colIndex = colIndex * 26 + colLetter.charCodeAt(i) - 64;
      }
      if (colIndex > 3) {
        const cell = worksheet[cellAddress];
        cell.t = "s";
        cell.v = String(cell.v);
      }
    }

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Timesheet");

    const fileNamePrefix =
      reportFor === "individual"
        ? employeesData[0]?.employeeInfo?.name
        : "All_Employees";
    const safeName = fileNamePrefix
      ? fileNamePrefix.replace(/\s+/g, "_")
      : "Report";

    XLSX.writeFile(
      workbook,
      `${safeName}_Timesheet_${startDate}_to_${endDate}.xlsx`,
    );
  };

  // ---------------------------------------------------------
  // PDF EXPORT (Handles both individual and all)
  // ---------------------------------------------------------
  const exportPdf = async (startDate: string, endDate: string) => {
    if (!printRef.current) return;

    const element = printRef.current;

    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#ffffff",
      logging: false,
      onclone: (clonedDoc) => {
        const style = clonedDoc.createElement("style");
        style.innerHTML = `
          * {
            color: #333333 !important;
            border-color: #d1d5db !important;
            background-color: transparent !important;
          }
        `;
        clonedDoc.head.appendChild(style);
      },
    });

    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();

    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    if (imgHeight > pdfHeight) {
      const scaleFactor = pdfHeight / imgHeight;
      const scaledWidth = imgWidth * scaleFactor;
      const scaledHeight = imgHeight * scaleFactor;
      const xOffset = (pdfWidth - scaledWidth) / 2;
      pdf.addImage(imgData, "PNG", xOffset, 0, scaledWidth, scaledHeight);
    } else {
      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    }

    const fileNamePrefix =
      reportFor === "individual"
        ? employeesData[0]?.employeeInfo?.name
        : "All_Employees";
    const safeName = fileNamePrefix
      ? fileNamePrefix.replace(/\s+/g, "_")
      : "Report";

    pdf.save(`${safeName}_Timesheet_${startDate}_to_${endDate}.pdf`);
  };

  // ---------------------------------------------------------
  // SUBMIT
  // ---------------------------------------------------------
  const onSubmit = async (data: FormValues) => {
    if (!validateDateRange(data.dateFrom, data.dateTo)) return;

    setIsExporting(true);
    const toastId = toast.loading(
      `Generating ${exportFormat.toUpperCase()}...`,
    );

    try {
      if (!rawTimesheet.length) {
        toast.error("No records found for the selected range.", {
          id: toastId,
        });
        setIsExporting(false);
        return;
      }

      if (exportFormat === "excel") {
        exportExcel(data.dateFrom, data.dateTo);
      } else {
        await exportPdf(data.dateFrom, data.dateTo);
      }

      toast.success("Report downloaded successfully!", { id: toastId });
      closeModal();
    } catch (error: any) {
      console.error("Export failed:", error);
      toast.error(error?.data?.message || "Failed to generate the report.", {
        id: toastId,
      });
    } finally {
      setIsExporting(false);
    }
  };

  if (!isModalOpen) return null;

  // Pre-calculate dates for the hidden template
  const datesList = dateFrom && dateTo ? getDatesBetween(dateFrom, dateTo) : [];

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl relative overflow-hidden">
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Header */}
          <div className="flex items-start justify-between">
            <div>
              <h4 className="font-Montserrat text-lg font-semibold text-neutral-5">
                {reportFor === "all"
                  ? "Export Complete Timesheet Report"
                  : "Export Individual Timesheet Report"}
              </h4>
              <p className="mt-1 text-sm text-neutral-65">
                {reportFor === "all"
                  ? "Download working-hour records for all active employees."
                  : "Download working-hour records for the selected employee."}
              </p>
            </div>

            <button
              type="button"
              onClick={closeModal}
              disabled={isExporting}
              className="text-neutral-65 hover:text-red-500"
            >
              <RxCrossCircled size={22} />
            </button>
          </div>

          {/* Report information */}
          {reportFor === "all" && (
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-neutral-98 bg-neutral-105/50 p-3">
              <FiUsers className="mt-0.5 text-primary-10" size={19} />
              <div>
                <p className="text-sm font-semibold text-neutral-40">
                  All Active Employees
                </p>
                <p className="mt-1 text-xs text-neutral-65">
                  The report includes employee details, daily logged hours, and
                  total hours for the selected period.
                </p>
              </div>
            </div>
          )}

          {/* Export Format */}
          <div className="mt-6">
            <label className="mb-3 block text-sm font-semibold text-neutral-40">
              Select Export Format
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setExportFormat("excel")}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                  exportFormat === "excel"
                    ? "border-primary-10 bg-primary-10/5 ring-1 ring-primary-10"
                    : "border-neutral-98 hover:border-neutral-65"
                }`}
              >
                <BiSpreadsheet
                  size={24}
                  className={
                    exportFormat === "excel"
                      ? "text-primary-10"
                      : "text-neutral-65"
                  }
                />
                <span className="mt-3 text-sm font-semibold text-neutral-40">
                  Excel (.xlsx)
                </span>
                <span className="mt-1 text-xs text-neutral-65">
                  For calculations and analysis
                </span>
              </button>

              <button
                type="button"
                onClick={() => setExportFormat("pdf")}
                className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                  exportFormat === "pdf"
                    ? "border-primary-10 bg-primary-10/5 ring-1 ring-primary-10"
                    : "border-neutral-98 hover:border-neutral-65"
                }`}
              >
                <FiFileText
                  size={24}
                  className={
                    exportFormat === "pdf"
                      ? "text-primary-10"
                      : "text-neutral-65"
                  }
                />
                <span className="mt-3 text-sm font-semibold text-neutral-40">
                  PDF Document
                </span>
                <span className="mt-1 text-xs text-neutral-65">
                  For sharing and printing
                </span>
              </button>
            </div>
          </div>

          {/* Date Range */}
          <div className="mt-6">
            <label className="mb-3 block text-sm font-semibold text-neutral-40">
              Select Date Range
            </label>
            <div className="grid grid-cols-2 gap-3">
              <TextInput
                label="Date From"
                type="date"
                error={errors.dateFrom}
                {...register("dateFrom", {
                  required: "Please select a start date",
                  onChange: () => clearErrors("dateTo"),
                })}
              />
              <TextInput
                label="Date To"
                type="date"
                error={errors.dateTo}
                {...register("dateTo", {
                  required: "Please select an end date",
                })}
              />
            </div>
          </div>

          {/* Footer */}
          <div className="mt-7 flex justify-end gap-3 border-t border-neutral-98 pt-5">
            <Button
              variant="secondary"
              label="Cancel"
              type="button"
              onClick={closeModal}
              disabled={isExporting}
            />
            <Button
              variant="primary"
              label={
                isExporting
                  ? "Generating..."
                  : `Export ${exportFormat === "excel" ? "Excel" : "PDF"}`
              }
              type="submit"
              classNames="py-2 px-4"
              isLoading={isExporting}
            />
          </div>
        </form>

        {/* ---------------------------------------------------------
            HIDDEN PDF TEMPLATE
            Now loops dynamically to handle multiple employees
        --------------------------------------------------------- */}
        {dateFrom && dateTo && employeesData.length > 0 && (
          <div className="absolute top-0 left-0 z-[-1] opacity-0 pointer-events-none">
            <div
              ref={printRef}
              className="w-[800px] bg-white px-10 py-6 font-sans"
              style={{ color: "#333" }}
            >
              {/* Header */}
              <div className="flex justify-between items-start border-b-2 border-gray-800 pb-6 mb-6">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-1">
                    Timesheet Report{" "}
                    {reportFor === "all" ? " (All Employees)" : ""}
                  </h1>
                  <p className="text-sm text-gray-500 mt-2">
                    Period: {new Date(dateFrom).toLocaleDateString()} -{" "}
                    {new Date(dateTo).toLocaleDateString()}
                  </p>
                </div>
                {reportFor === "individual" && (
                  <div className="text-right">
                    <h2 className="text-xl font-semibold text-gray-800">
                      {employeesData[0]?.employeeInfo?.name || "Employee Name"}
                    </h2>
                    <p className="text-sm text-gray-600">
                      {employeesData[0]?.employeeInfo?.email}
                    </p>
                    <p className="text-sm text-gray-600">
                     Employee ID: {employeesData[0]?.employeeInfo?.employeeId}
                    </p>
                  </div>
                )}
              </div>

              {/* Render a table for EACH employee */}
              {employeesData.map((empData: any, index: number) => {
                const info = empData.employeeInfo;
                const totalEmpHours = empData.entries.reduce(
                  (sum: number, entry: any) => sum + Number(entry.hours || 0),
                  0,
                );

                return (
                  <div key={info?._id || index} className="mb-10">
                    {reportFor === "all" && (
                      <div className="mb-3">
                        <h3 className="text-lg font-bold text-gray-800">
                          {info?.name || "Employee Name"}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {info?.email} • ID: {info?._id}
                        </p>
                      </div>
                    )}

                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-100 border-b border-gray-300">
                          <th className="py-2 px-3 text-sm font-semibold text-gray-700 w-1/3">
                            Date
                          </th>
                          <th className="py-2 px-3 text-sm font-semibold text-gray-700 text-center">
                            Hours Logged
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {datesList.map((dateStr) => {
                          const entry = empData.entries.find(
                            (t: any) =>
                              t &&
                              t.date && // <-- ADD THIS CHECK
                              new Date(t.date).toISOString().slice(0, 10) ===
                                dateStr,
                          );
                          return (
                            <tr
                              key={dateStr}
                              className="border-b border-gray-200"
                            >
                              <td className="py-2 px-3 text-sm text-gray-800">
                                {new Date(dateStr).toLocaleDateString("en-US", {
                                  weekday: "short",
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                })}
                              </td>
                              <td className="py-2 px-3 text-sm text-gray-800 text-center">
                                {entry ? entry.hours : "-"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-gray-50 border-t-2 border-gray-800">
                          <td className="py-3 px-3 text-base font-bold text-gray-900">
                            Total Hours
                          </td>
                          <td className="py-3 px-3 text-base font-bold text-gray-900 text-center">
                            {totalEmpHours}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                );
              })}

              {/* PDF Footer */}
              <div className="mt-12 pt-4 border-t border-gray-200 text-xs text-center text-gray-400">
                Generated by AlgoQuad HR Portal on {new Date().toLocaleString()}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DownloadReportModal;
