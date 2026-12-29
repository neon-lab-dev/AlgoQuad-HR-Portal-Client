/* eslint-disable @typescript-eslint/no-explicit-any */
import { baseApi } from "../Api/baseApi";

const candidatesApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
   getAllCandidates: builder.query<
  any,
  {
    jobId?: string;
    keyword?: string;
    status?: string;
    rating?: string;
    department?: string;
    domainExpertise?: string;
    topSkills?: string;
    skip?: number;
    limit?: number;
    page?: number;
  }
>({
  query: (filters) => {
    const params = new URLSearchParams();

    if (filters.jobId) params.append("jobId", filters.jobId);

    if (filters.keyword) params.append("keyword", filters.keyword);

    if (filters.status && filters.status !== "all")
      params.append("status", filters.status);

    if (filters.rating && filters.rating !== "all")
      params.append("rating", filters.rating);

    if (filters.department && filters.department !== "all")
      params.append("department", filters.department);

    if (filters.domainExpertise)
      params.append("domainExpertise", filters.domainExpertise);

    if (filters.topSkills) params.append("topSkills", filters.topSkills);

    if (filters.skip !== undefined)
      params.append("skip", String(filters.skip));

    if (filters.limit !== undefined)
      params.append("limit", String(filters.limit));

    if (filters.page !== undefined)
      params.append("page", String(filters.page));

    return {
      url: `/candidate?${params.toString()}`,
      method: "GET",
      credentials: "include",
    };
  },
  providesTags: ["application", "jobs"],
}),

    getSingleApplicationById: builder.query({
      query: (id) => ({
        url: `/application/${id}`,
        method: "GET",
        credentials: "include",
      }),
      providesTags: ["jobs"],
    }),

    deleteApplication: builder.mutation<any, string>({
      query: (id) => ({
        url: `/job/delete/${id}`,
        method: "DELETE",
        credentials: "include",
      }),
      invalidatesTags: ["application", "jobs"],
    }),

    updateApplication: builder.mutation<any, any>({
      query: ({ id, data }) => ({
        url: `/application/update/${id}`,
        method: "PATCH",
        body: data,
        credentials: "include",
      }),
      invalidatesTags: ["application", "jobs"],
    }),

    addCandidate: builder.mutation<any, any>({
      query: (data) => ({
        url: `/application/add-candidate`,
        method: "POST",
        body: data,
        credentials: "include",
      }),
      invalidatesTags: ["application", "jobs"],
    }),

    bulkUpdateApplicationsStatus: builder.mutation<any, any>({
      query: (data) => ({
        url: `/application/update/bulk`,
        method: "PATCH",
        body: data,
        credentials: "include",
      }),
      invalidatesTags: ["application", "jobs"],
    }),

    bulkDeleteApplications: builder.mutation<any, any>({
      query: (data) => ({
        url: `/application/delete/bulk`,
        method: "DELETE",
        body: data,
        credentials: "include",
      }),
      invalidatesTags: ["application", "jobs"],
    }),
  }),
});

export const {
  useGetAllCandidatesQuery,
  useGetSingleApplicationByIdQuery,
  useDeleteApplicationMutation,
  useUpdateApplicationMutation,
  useAddCandidateMutation,
  useBulkUpdateApplicationsStatusMutation,
  useBulkDeleteApplicationsMutation
} = candidatesApi;
