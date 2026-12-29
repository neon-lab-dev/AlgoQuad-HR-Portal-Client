// src/pages/hr/AddCandidate.tsx
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiStar,
  FiFileText,
  FiUploadCloud,
  FiX,
} from "react-icons/fi";
import toast from "react-hot-toast";

import DashboardContainer from "../../../../components/Dashboard/SharedComponents/DashboardContainer/DashboardContainer";
import TextInput from "../../../../components/Reusable/TextInput/TextInput";
import TextArea from "../../../../components/Reusable/TextArea/TextArea";
import SelectDropdown from "../../../../components/Reusable/SelectDropdown/SelectDropdown";
import Button from "../../../../components/Reusable/Button/Button";
import { DynamicList } from "../AddOrEditJob/AddOrEditJob";
import { useAddCandidateMutation } from "../../../../redux/Features/Application/applicationApi";
import { useGetSingleApplicationByIdQuery } from "../../../../redux/Features/Application/applicationApi";
import { useUpdateApplicationMutation } from "../../../../redux/Application/applicationApi";
import { useSelector } from "react-redux";
import { useCurrentUser } from "../../../../redux/Features/Auth/authSlice";
import type { TUser } from "../../../../types/user.types";
import { useGetAllEmployeesQuery } from "../../../../redux/Features/Employee/employeeApi";

// ---- Options ----
const SOURCE_OPTIONS = ["HR", "Referral", "LinkedIn", "System", "Other"];
const STATUS_OPTIONS = [
  "New",
  "Screening",
  "Interview",
  "Selected",
  "Rejected",
  "Hired",
];

export type TAddCandidateFormValues = {
  name: string;
  email: string;
  phoneNumber: string;
  jobId: string;
  experience: string;
  source: string;
  referredBy: string;
  status: string;
  resumeRating: number;
  notes: string;
  domainExpertise: string;
  topSkills: string[];
};

const EMPTY: TAddCandidateFormValues = {
  name: "",
  email: "",
  phoneNumber: "",
  jobId: "",
  experience: "",
  source: "HR",
  referredBy: "",
  status: "New",
  resumeRating: 0,
  notes: "",
  domainExpertise: "",
  topSkills: [""],
};

const AddOrEditCandidate = () => {
  const { jobId } = useParams<{ jobId: string }>();
  const { id } = useParams<{ id: string }>(); // application/candidate id for edit
  const isEditMode = Boolean(id);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [addCandidate, { isLoading: isAdding }] = useAddCandidateMutation();
  const [updateApplication, { isLoading: isUpdating }] =
    useUpdateApplicationMutation();

  // Fetch existing application for edit mode
  const { data: singleApplicationResponse, isLoading: isLoadingSingle } =
    useGetSingleApplicationByIdQuery(id!, {
      skip: !isEditMode,
    });

  const existingApplication = singleApplicationResponse?.data;

  const user = useSelector(useCurrentUser) as TUser;
  const role = user?.role;
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>("");

  const { data, isLoading: isLoadingEmployees } = useGetAllEmployeesQuery({
    limit: 1000,
  });
  const employees = data?.data || [];

  // ---- File Upload State ----
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [resumeError, setResumeError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    control,
    formState: { errors },
  } = useForm<TAddCandidateFormValues>({ defaultValues: EMPTY });

  const topSkillsArray = useFieldArray<any>({
    control,
    name: "topSkills",
  });

  const rating = watch("resumeRating");
  const source = watch("source");

  // Pre-fill jobId if passed in URL (Add mode)
  useEffect(() => {
    const jobParam = searchParams.get("job");
    if (jobParam) {
      setValue("jobId", jobParam);
    }
  }, [searchParams, setValue]);

  // Pre-fill form when editing
  useEffect(() => {
    if (isEditMode && existingApplication) {
      const app = existingApplication;
      const skills =
        Array.isArray(app.topSkills) && app.topSkills.length > 0
          ? app.topSkills
          : [""];

      reset({
        name: app.name || "",
        email: app.email || "",
        phoneNumber: app.phoneNumber || "",
        jobId: app.jobId?._id || app.jobId || "",
        experience: app.experience || "",
        source: app.source || "HR",
        referredBy: app.referredBy?._id || "",
        status: app.status || "New",
        resumeRating: app.resumeRating ?? 0,
        notes: app.notes || "",
        domainExpertise: app.domainExpertise || "",
        topSkills: skills,
      });

      if (app.referredBy?._id) {
        setSelectedEmployeeId(app.referredBy._id);
      }
    }
  }, [isEditMode, existingApplication, reset]);

  // ---- File Upload Handler ----
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setResumeError(null);

    if (!file) {
      setResumeFile(null);
      return;
    }

    if (file.type !== "application/pdf") {
      setResumeError("Only PDF files are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setResumeError("File must be smaller than 5 MB.");
      e.target.value = "";
      return;
    }

    setResumeFile(file);
  };

  const clearFile = () => {
    setResumeFile(null);
    setResumeError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // ---- Submit ----
  const handleFormSubmit = async (data: TAddCandidateFormValues) => {
    // In Add mode, resume is mandatory. In Edit mode, resume is optional (existing kept)
    if (!isEditMode && !resumeFile) {
      setResumeError("Please upload the candidate's PDF resume.");
      return;
    }

    // Normalize topSkills
    const cleanedTopSkills = (data.topSkills || [])
      .map((s) => s.trim())
      .filter(Boolean);

    if (cleanedTopSkills.length === 0) {
      toast.error("At least one top skill is required.");
      return;
    }

    if (!data.domainExpertise.trim()) {
      toast.error("Domain expertise is required.");
      return;
    }

    /* ================================================================
     * EDIT MODE → JSON PATCH via updateApplication
     * ================================================================ */
    if (isEditMode && id) {
      const payload = {
        name: data.name,
        email: data.email.toLowerCase(),
        phoneNumber: data.phoneNumber,
        experience: data.experience,
        source: data.source,
        referredBy: selectedEmployeeId || undefined,
        status: data.status,
        resumeRating: Number(data.resumeRating),
        notes: data.notes,
        domainExpertise: data.domainExpertise.trim(),
        topSkills: cleanedTopSkills,
      };

      try {
        await updateApplication({
         id: id,
         data: payload,
        }).unwrap();
        toast.success("Candidate updated successfully.");
        navigate(-1);
      } catch (err: any) {
        console.error(err);
        toast.error(err?.data?.message || "Failed to update candidate.");
      }
      return;
    }

    /* ================================================================
     * ADD MODE → FormData via addCandidate
     * ================================================================ */
    const formData = new FormData();

    formData.append("name", data.name);
    formData.append("email", data.email);
    formData.append("phoneNumber", data.phoneNumber);

    if (jobId) {
      formData.append("jobId", jobId);
    }

    formData.append("experience", data.experience);
    formData.append("source", data.source);
    if (selectedEmployeeId) {
      formData.append("referredBy", selectedEmployeeId);
    }
    formData.append("status", data.status);
    formData.append("resumeRating", String(data.resumeRating));
    formData.append("notes", data.notes);
    formData.append("domainExpertise", data.domainExpertise.trim());
    formData.append("topSkills", JSON.stringify(cleanedTopSkills));

    if (resumeFile) {
      formData.append("file", resumeFile);
    }

    try {
      await addCandidate(formData).unwrap();
      toast.success("Candidate added successfully.");
      if (jobId) {
        navigate(`/dashboard/${role}/applications/${jobId}`);
      } else {
        navigate(`/dashboard/${role}/candidates`);
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err?.data?.message || "Failed to add candidate.");
    }
  };

  if (isEditMode && isLoadingSingle) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <p className="text-neutral-65">Loading candidate…</p>
      </div>
    );
  }

  return (
    <div className="font-Montserrat">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-neutral-40 hover:text-neutral-30 text-sm"
        >
          <FiArrowLeft />
          Back
        </button>
      </div>

      <DashboardContainer>
        <div className="mb-6">
          <h1 className="text-xl font-bold text-neutral-40">
            {isEditMode ? "Edit Candidate" : "Add New Candidate"}
          </h1>
          <p className="text-sm text-neutral-65 mt-1">
            {isEditMode
              ? "Update candidate details, domain expertise, and skills."
              : "Add a candidate manually or on behalf of an employee referral."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="flex flex-col gap-8"
        >
          {/* ================= SECTION 1: Personal Info ================= */}
          <Section title="Personal Information">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextInput
                label="Full Name"
                placeholder="e.g. Mrinali Roy"
                error={errors.name}
                isRequired={isEditMode ? false : true}
                {...register("name", { required: "Name is required" })}
              />
              <TextInput
                label="Email"
                type="email"
                placeholder="e.g. mrinali.roy@example.com"
                error={errors.email}
                isRequired
                {...register("email", {
                  required: "Email is required",
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: "Enter a valid email",
                  },
                })}
              />
              <TextInput
                label="Phone Number"
                placeholder="e.g. +91 98765 43201"
                error={errors.phoneNumber}
                isRequired
                {...register("phoneNumber", {
                  required: "Phone is required",
                  pattern: {
                    value: /^[+\d][\d\s\-()]{6,}$/,
                    message: "Enter a valid phone number",
                  },
                })}
              />
              <TextInput
                label="Experience"
                placeholder="e.g. 5 years"
                error={errors.experience}
                isRequired
                {...register("experience", {
                  required: "Experience is required",
                })}
              />
            </div>
          </Section>

          {/* ================= SECTION 2: Application Details ================= */}
          <Section title="Application Details">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <SelectDropdown
                label="Status"
                {...register("status", { required: "Status is required" })}
                error={errors.status}
                options={STATUS_OPTIONS}
              />
              <SelectDropdown
                label="Source"
                {...register("source", { required: "Source is required" })}
                error={errors.source}
                options={SOURCE_OPTIONS}
              />

              {source === "Referral" && (
                <div className="flex flex-col gap-1 w-full">
                  <label className="flex flex-row items-center w-full justify-between text-neutral-65">
                    <span className="text-neutral-10 leading-[18px] text-[15px] font-medium tracking-[-0.16] ">
                      Select Employee
                    </span>
                    <span>
                      <span className="text-neutral-85 leading-4 text-[13px] font-medium tracking-[-0.14]">
                        Required
                      </span>
                    </span>
                  </label>
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    disabled={isLoadingEmployees}
                    className="w-full px-4 py-[14px] rounded-lg bg-white border-2 leading-[18px] focus:outline-none focus:border-primary-10 transition duration-300 cursor-pointer capitalize border-neutral-95"
                  >
                    <option value="">-- Choose an employee --</option>
                    {employees.map((emp: any) => (
                      <option key={emp.userId?._id} value={emp?._id}>
                        {emp.userId?.name} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </Section>

          {/* ================= SECTION 3: Expertise & Skills ================= */}
          <Section title="Domain Expertise & Top Skills">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <TextInput
                label="Domain Expertise"
                placeholder="e.g. QA Tester Mobile App, Business Analyst Banking"
                error={errors.domainExpertise}
                isRequired
                {...register("domainExpertise", {
                  required: "Domain expertise is required",
                })}
              />

              <div>
                <DynamicList
                  label="Top Skills"
                  placeholder="Type a skill and press Enter…"
                  fields={topSkillsArray.fields as any}
                  register={register}
                  name="topSkills"
                  onAdd={() => {
                    topSkillsArray.append("" as any);
                  }}
                  onRemove={(i) => topSkillsArray.remove(i)}
                  watch={watch}
                  setValue={setValue}
                  error={errors.topSkills as any}
                  chipStyle="skill"
                />
              </div>
            </div>
          </Section>

          {/* ================= SECTION 4: Evaluation ================= */}
          <Section title="Evaluation">
            <div>
              <label className="block text-sm text-neutral-40 mb-2">
                Initial Resume Rating (0–10)
              </label>
              <div className="flex items-center gap-3">
                <FiStar className="text-yellow-500" size={20} />
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={1}
                  value={rating || 0}
                  onChange={(e) =>
                    setValue("resumeRating", Number(e.target.value))
                  }
                  className="flex-1 accent-primary-10"
                />
                <span className="w-10 text-right font-semibold text-neutral-40">
                  {rating || 0}/10
                </span>
              </div>
              <input type="hidden" {...register("resumeRating")} />
            </div>

            <div className="mt-5">
              <TextArea
                label="Internal Notes"
                placeholder="Any internal notes about this candidate..."
                isRequired={false}
                error={errors.notes}
                {...register("notes")}
              />
            </div>
          </Section>

          {/* ================= SECTION 5: Resume Upload ================= */}
          <Section title="Resume / CV">
            <div className="flex flex-col gap-2">
              {!resumeFile ? (
                <label
                  htmlFor="resume-upload"
                  className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-neutral-98 rounded-xl px-4 py-8 cursor-pointer hover:border-primary-10 hover:bg-neutral-105/50 transition-colors"
                >
                  <FiUploadCloud size={28} className="text-neutral-50" />
                  <p className="text-sm text-neutral-40 font-medium">
                    {isEditMode
                      ? "Click to replace resume (optional)"
                      : "Click to upload candidate's resume"}
                  </p>
                  <p className="text-xs text-neutral-65">
                    PDF format only. Max 5 MB.
                  </p>
                  <input
                    id="resume-upload"
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              ) : (
                <div className="flex items-center justify-between gap-3 border border-neutral-98 rounded-xl px-4 py-3 bg-neutral-105">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-12 rounded bg-white border border-neutral-98 flex items-center justify-center shrink-0">
                      <FiFileText className="text-red-500" size={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-neutral-40 truncate">
                        {resumeFile.name}
                      </p>
                      <p className="text-xs text-neutral-65">
                        {(resumeFile.size / 1024).toFixed(0)} KB · PDF
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={clearFile}
                    className="w-8 h-8 flex items-center justify-center rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                    aria-label="Remove file"
                  >
                    <FiX size={16} />
                  </button>
                </div>
              )}

              {isEditMode && !resumeFile && existingApplication?.resumeUrl && (
                <p className="text-xs text-neutral-65">
                  Current resume is kept unless you upload a new one.
                </p>
              )}

              {resumeError && (
                <p className="text-xs text-red-500 mt-1">{resumeError}</p>
              )}
            </div>
          </Section>

          {/* ================= ACTIONS ================= */}
          <div className="flex justify-end gap-4 pt-4 border-t border-neutral-98">
            <Button
              variant="custom"
              label="Cancel"
              type="button"
              classNames="py-2 px-4"
              onClick={() => navigate(-1)}
            />
            <Button
              variant="primary"
              label={isEditMode ? "Update Candidate" : "Add Candidate"}
              type="submit"
              classNames="py-2 px-4"
              isLoading={isAdding || isUpdating}
            />
          </div>
        </form>
      </DashboardContainer>
    </div>
  );
};

export default AddOrEditCandidate;

/* ============================================================
 * Reusable Section Header
 * ============================================================ */
const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="flex flex-col gap-4">
    <div className="flex items-baseline gap-3 pb-2 border-b border-neutral-98">
      <h2 className="text-sm font-semibold text-neutral-40 uppercase tracking-wide">
        {title}
      </h2>
    </div>
    {children}
  </section>
);