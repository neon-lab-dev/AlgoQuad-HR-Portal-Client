<<<<<<< HEAD
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import {
  FiUsers,
  FiClock,
  FiUserCheck,
  FiCheckCircle,
  FiXCircle,
  FiEye,
  FiEdit3,
  FiStar,
  FiTrash2,
  FiRefreshCw,
  FiFilter,
} from "react-icons/fi";
import { useSelector } from "react-redux";
import { useCurrentUser } from "../../../redux/Features/Auth/authSlice";
import type { TUser } from "../../../types/user.types";
import {
  useBulkDeleteApplicationsMutation,
  useBulkUpdateApplicationsStatusMutation,
} from "../../../redux/Application/applicationApi";
import { useGetAllCandidatesQuery } from "../../../redux/Candidates/candidatesApi";
import toast from "react-hot-toast";
import type { BulkAction } from "../../../components/Reusable/Table/Table";
import { formatDate } from "../../../utils/formatDate";
import StatusCard from "../../../components/Dashboard/SharedComponents/StatusCard/StatusCard";
import DashboardContainer from "../../../components/Dashboard/SharedComponents/DashboardContainer/DashboardContainer";
import SearchInput from "../../../components/Reusable/SearchInput/SearchInput";
import Button from "../../../components/Reusable/Button/Button";
import Table from "../../../components/Reusable/Table/Table";
import ChangeApplicationStatusModal from "../../../components/AdminDashboard/ApplicationsPage/ChangeApplicationStatusModal/ChangeApplicationStatusModal";
import CandidateFiltersDrawer, {
  type CandidateFilterValues,
} from "../../../components/AdminDashboard/CandidatesPage/CandidateFiltersDrawer/CandidateFiltersDrawer";
import CandidateStatusBadge from "../../../components/Reusable/CandidateStatusBadge/CandidateStatusBadge";

const STATUS_OPTIONS = [
  "New",
  "Screening",
  "Interview",
  "Selected",
  "Rejected",
  "Hired",
];

const Candidates = () => {
  const navigate = useNavigate();
  const user = useSelector(useCurrentUser) as TUser;
  const role = user?.role;

  // ---- Pagination ----
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const skip = (page - 1) * limit;

  // ---- Single source of truth for all filters (including keyword) ----
  const [appliedFilters, setAppliedFilters] = useState<CandidateFilterValues>({
    keyword: "",
    domainExpertise: "",
    topSkills: "",
    status: "all",
    rating: "all",
  });

  // Drawer state
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  const [selectedApplicationId, setSelectedApplicationId] = useState<string>("");

  const [bulkUpdateApplicationsStatus] =
    useBulkUpdateApplicationsStatusMutation();
  const [bulkDeleteApplications] = useBulkDeleteApplicationsMutation();

  const {
    data: candidatesResponse,
    isLoading,
    isFetching,
  } = useGetAllCandidatesQuery({
    keyword: appliedFilters.keyword || undefined,
    domainExpertise: appliedFilters.domainExpertise || undefined,
    topSkills: appliedFilters.topSkills || undefined,
    status:
      appliedFilters.status !== "all" ? appliedFilters.status : undefined,
    rating:
      appliedFilters.rating !== "all" ? appliedFilters.rating : undefined,
    skip,
    limit,
  });

  const allCandidates = candidatesResponse?.data?.candidates || [];
  const totalPages = candidatesResponse?.data?.meta?.totalPages || 1;

  // Count active filters (including keyword)
  const activeFilterCount = [
    appliedFilters.keyword.trim() !== "",
    appliedFilters.domainExpertise.trim() !== "",
    appliedFilters.topSkills.trim() !== "",
    appliedFilters.status !== "all",
    appliedFilters.rating !== "all",
  ].filter(Boolean).length;

  // ---- Status-change modal state ----
  const [isChangeStatusModalOpen, setIsChangeStatusModalOpen] =
    useState<boolean>(false);

  // ---- Top stats ----
  const stats = {
    total: allCandidates?.length || 0,
    new: allCandidates?.filter((c: any) => c.status === "New").length || 0,
    screening:
      allCandidates?.filter((c: any) => c.status === "Screening").length || 0,
    interview:
      allCandidates?.filter((c: any) => c.status === "Interview").length || 0,
    selected:
      allCandidates?.filter((c: any) => c.status === "Selected").length || 0,
    hired: allCandidates?.filter((c: any) => c.status === "Hired").length || 0,
  };

  // ---- Handlers ----
  const openStatusModal = (row: any) => {
    setSelectedApplicationId(row?._id);
    setIsChangeStatusModalOpen(true);
  };

  const handleApplyFilters = (newFilters: CandidateFilterValues) => {
    setAppliedFilters(newFilters);
    setPage(1);
  };

  const handleClearFilters = () => {
    setAppliedFilters({
      keyword: "",
      domainExpertise: "",
      topSkills: "",
      status: "all",
      rating: "all",
    });
    setPage(1);
  };

  // ---- BULK ACTIONS ----
  const handleBulkStatusChange = async (ids: string[], status: string) => {
    if (!status) return;

    const payload = {
      updates: ids.map((id) => ({
        applicationId: id,
        status: status,
      })),
    };

    toast.promise(bulkUpdateApplicationsStatus(payload).unwrap(), {
      loading: `Updating ${ids.length} candidates to ${status}...`,
      success: () => `Successfully marked as ${status}!`,
      error: (err) => err?.data?.message || "Failed to update candidates.",
    });
  };

  const handleBulkDelete = async (ids: string[]) => {
    toast.promise(bulkDeleteApplications({ applicationIds: ids }).unwrap(), {
      loading: `Deleting ${ids.length} candidates...`,
      success: () => "Successfully deleted the record!",
      error: (err) => err?.data?.message || "Failed to delete candidates.",
    });
  };

  const bulkActions: BulkAction[] = [
    {
      label: "Change Status",
      icon: <FiRefreshCw />,
      isDropdown: true,
      dropdownOptions: STATUS_OPTIONS.map((status) => ({
        label: status,
        value: status,
      })),
      onClick: (ids, status) => handleBulkStatusChange(ids, status),
      className: "text-neutral-200",
    },
    {
      label: "Delete",
      icon: <FiTrash2 />,
      onClick: (ids) => handleBulkDelete(ids),
      className: "text-red-400 hover:text-red-300",
    },
  ];

  // ---- Table data ----
const tableData =
  allCandidates?.map((c: any) => {
    const skills: string[] = Array.isArray(c.topSkills) ? c.topSkills : [];
    const visibleSkills = skills.slice(0, 3);
    const remainingCount = skills.length - visibleSkills.length;

    return {
      _id: c._id,
      candidate: {
        name: c.name,
        email: c.email,
        phone: c.phoneNumber,
      },
      domainExpertise: c.domainExpertise || "—",
      topSkills:
        skills.length > 0 ? (
          <div className="flex flex-wrap gap-1 max-w-[180px]">
            {visibleSkills.map((skill, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 text-xs bg-slate-100 text-slate-700 border border-slate-300 rounded"
              >
                {skill}
              </span>
            ))}
            {remainingCount > 0 && (
              <span
                title={skills.join(", ")}
                className="px-2 py-0.5 text-xs bg-primary-10/20 text-primary-10 rounded font-medium cursor-help"
              >
                +{remainingCount} more
              </span>
            )}
          </div>
        ) : (
          <span className="text-neutral-65">—</span>
        ),
      experience: `${c.experience || "—"}`,
      source: <span className="capitalize">{c.source || "—"}</span>,
      referredBy: (
        <span>
          {c.referredBy?.name ? c.referredBy?.name : "—"}
          {c.referredBy?.email && (
            <>
              <br />
              <span className="text-xs text-neutral-65">
                {c.referredBy?.email}
              </span>
            </>
          )}
        </span>
      ),
      resume: c.resumeUrl ? (
        <a
          href={c.resumeUrl}
          target="_blank"
          rel="noreferrer"
          className="text-primary underline"
        >
          View Resume
        </a>
      ) : (
        <span className="text-neutral-65">—</span>
      ),
      rating: c.resumeRating ?? "—",
      status: c.status, // <-- Added back
      appliedDate: formatDate(c.createdAt),
      _raw: c,
    };
  }) || [];

const columns = [
  {
    key: "candidate",
    label: "Candidate",
    render: (row: any) => (
      <div className="flex flex-col leading-tight">
        <button
          type="button"
          onClick={() =>
            navigate(`/dashboard/${role}/application/${row._id}`)
          }
          className="text-primary hover:underline font-medium text-left"
        >
          {row.candidate.name}
        </button>
        <span className="text-xs text-neutral-65">{row.candidate.email}</span>
        <span className="text-xs text-neutral-65">{row.candidate.phone}</span>
      </div>
    ),
  },
  { key: "domainExpertise", label: "Domain Expertise" },
  {
    key: "topSkills",
    label: "Top Skills",
    render: (row: any) => row.topSkills,
  },
  { key: "experience", label: "Exp" },
  { key: "source", label: "Source" },
  { key: "referredBy", label: "Referred By" },
  { key: "resume", label: "Resume" },
  {
    key: "rating",
    label: "Rating",
    render: (row: any) => (
      <span className="inline-flex items-center gap-1 text-neutral-40">
        <FiStar className="text-yellow-500" size={14} />
        {row.rating}
      </span>
    ),
  },
  {
    key: "status",
    label: "Status",
    render: (row: any) => <CandidateStatusBadge status={row.status} />,
  },
  { key: "appliedDate", label: "Added" },
];

  const actions = [
  {
    icon: <FiEye />,
    label: "View Details",
    onClick: (row: any) =>
      navigate(`/dashboard/${role}/application/${row._id}`),
  },
  {
    icon: <FiEdit3 />,
    label: "Change Status",
    onClick: (row: any) => openStatusModal(row._raw),
    className: "text-indigo-600",
  },
  {
    icon: <FiEdit3 />,
    label: "Edit Details",
    onClick: (row: any) =>
      navigate(`/dashboard/${role}/candidate/edit/${row._id}`),
    className: "text-primary-10",
  },
];

  // ---- Export ----
  const handleExport = () => {
    if (!allCandidates?.length) return;
    const exportData = allCandidates?.map((c: any) => ({
      ID: c._id,
      Name: c.name,
      Email: c.email,
      Phone: c.phoneNumber,
      "Domain Expertise": c.domainExpertise || "",
      "Top Skills": Array.isArray(c.topSkills) ? c.topSkills.join(", ") : "",
      "Job / Pool": c.jobId?.title || "Talent Pool",
      Experience: c.experience,
      Source: c.source,
      Rating: c.resumeRating ?? "",
      Status: c.status,
      "Added Date": formatDate(c.createdAt),
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Candidates");
    const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
    saveAs(
      new Blob([buf], { type: "application/octet-stream" }),
      "candidates.xlsx"
    );
  };

  return (
    <div>
      {/* ---- Top stats ---- */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
        <StatusCard
          icon={<FiUsers size={28} />}
          value={stats.total}
          label="Total"
          badgeText="All"
          badgeBg="bg-blue-100"
          badgeBorder="border-blue-400"
          badgeTextColor="text-blue-600"
          onClick={() => handleClearFilters()}
        />
        <StatusCard
          icon={<FiClock size={28} />}
          value={stats.new}
          label="New"
          badgeText="Status"
          badgeBg="bg-slate-100"
          badgeBorder="border-slate-400"
          badgeTextColor="text-slate-600"
          onClick={() => {
            setAppliedFilters((prev) => ({ ...prev, status: "New" }));
            setPage(1);
          }}
        />
        <StatusCard
          icon={<FiUserCheck size={28} />}
          value={stats.screening}
          label="Screening"
          badgeText="Status"
          badgeBg="bg-yellow-100"
          badgeBorder="border-yellow-400"
          badgeTextColor="text-yellow-600"
          onClick={() => {
            setAppliedFilters((prev) => ({ ...prev, status: "Screening" }));
            setPage(1);
          }}
        />
        <StatusCard
          icon={<FiUsers size={28} />}
          value={stats.interview}
          label="Interview"
          badgeText="Status"
          badgeBg="bg-indigo-100"
          badgeBorder="border-indigo-400"
          badgeTextColor="text-indigo-600"
          onClick={() => {
            setAppliedFilters((prev) => ({ ...prev, status: "Interview" }));
            setPage(1);
          }}
        />
        <StatusCard
          icon={<FiCheckCircle size={28} />}
          value={stats.selected}
          label="Selected"
          badgeText="Status"
          badgeBg="bg-teal-100"
          badgeBorder="border-teal-400"
          badgeTextColor="text-teal-600"
          onClick={() => {
            setAppliedFilters((prev) => ({ ...prev, status: "Selected" }));
            setPage(1);
          }}
        />
        <StatusCard
          icon={<FiXCircle size={28} />}
          value={stats.hired}
          label="Hired"
          badgeText="Status"
          badgeBg="bg-green-100"
          badgeBorder="border-green-400"
          badgeTextColor="text-green-600"
          onClick={() => {
            setAppliedFilters((prev) => ({ ...prev, status: "Hired" }));
            setPage(1);
          }}
        />
      </div>

      {/* ---- Main panel ---- */}
      <div className="mt-6 font-Montserrat">
        <DashboardContainer>
          <div className="font-Montserrat flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col lg:flex-row gap-5 lg:gap-0 justify-between items-start">
              <div>
                <h1 className="text-xl font-bold text-neutral-40">
                  Candidates
                </h1>
                <p className="text-neutral-65">
                  Master database of candidates for current and future job openings
                </p>
              </div>

              <div className="flex justify-between items-center gap-4 flex-wrap">
                <div className="flex items-center gap-3 md:gap-2 flex-wrap">
                  {/* Top SearchInput bound to appliedFilters.keyword */}
                  <SearchInput
                    value={appliedFilters.keyword}
                    onChange={(val) => {
                      setAppliedFilters((prev) => ({
                        ...prev,
                        keyword: val,
                      }));
                      setPage(1);
                    }}
                    placeholder="Search by name, email, phone..."
                  />

                  {/* Filters Button */}
                  <button
                    type="button"
                    onClick={() => setIsFilterDrawerOpen(true)}
                    className="relative inline-flex items-center gap-2 py-2 px-4 rounded-lg border border-gray-300 text-sm font-medium text-neutral-40 hover:bg-gray-100 transition"
                  >
                    <FiFilter size={16} />
                    Filters
                    {activeFilterCount > 0 && (
                      <span className="ml-1 px-1.5 py-0.5 text-xs font-semibold bg-primary-10 text-white rounded-full">
                        {activeFilterCount}
                      </span>
                    )}
                  </button>

                  <Button
                    variant="secondary"
                    onClick={handleExport}
                    label="Export"
                    classNames="w-fit py-2 px-3"
                  />
                  <Button
                    variant="primary"
                    onClick={() => navigate(`/dashboard/${role}/candidate/add`)}
                    label="+ Add Candidate"
                    classNames="w-fit py-2 px-4 border-2 border-primary-10"
                  />
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              data={tableData}
              actions={actions}
              rowKey="_id"
              isLoading={isLoading || isFetching}
              page={page}
              onPageChange={setPage}
              totalPages={totalPages}
              limit={limit}
              setLimit={setLimit}
              selectable={true}
              bulkActions={bulkActions}
            />
          </div>
        </DashboardContainer>
      </div>

      {/* ---- Filters Drawer ---- */}
      <CandidateFiltersDrawer
        isOpen={isFilterDrawerOpen}
        onClose={() => setIsFilterDrawerOpen(false)}
        filters={appliedFilters}
        onApply={handleApplyFilters}
        onClear={handleClearFilters}
      />

      {/* ---- Status change modal ---- */}
      <ChangeApplicationStatusModal
        isModalOpen={isChangeStatusModalOpen}
        setIsModalOpen={setIsChangeStatusModalOpen}
        selectedApplicationId={selectedApplicationId}
      />
    </div>
  );
=======

const Candidates = () => {
    return (
        <div>
            hi
        </div>
    );
>>>>>>> 90334b3c8660594908e632ce5efc45b70eeb4995
};

export default Candidates;