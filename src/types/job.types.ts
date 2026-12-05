/* eslint-disable @typescript-eslint/no-explicit-any */

export type TEmploymentType = "Full-time" | "Part-time" | "Internship";
export type TJobStatus = "Active" | "Closed" | "Draft";

export type TJob = {
  _id: string;
  jobId: string;
  title: string;
  department: string;
  openings: number;
  description: string;
  skills: string[];
  location: string;
  employmentType: TEmploymentType;
  status: TJobStatus;
  responsibilities: string[];
  qualifications: string[];
  perks: string[];
  applications: string[];
  applicationDeadline: string;
  salary: {
    min?: number;
    max?: number;
    currency: string;
  };
  addedBy: any;
  createdAt?: Date;
  updatedAt?: Date;
};