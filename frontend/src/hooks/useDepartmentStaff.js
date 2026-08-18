import { useCallback, useEffect, useState } from "react";
import client from "../api/client";

const INITIAL_DATA = {
  departments: [],
  managers: [],
  supervisors: [],
  mentors: [],
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : "Some department staff records could not be loaded.";
}

export function useDepartmentStaff() {
  const [data, setData] = useState(INITIAL_DATA);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      client.get("/departments/"),
      client.get("/managers/"),
      client.get("/supervisors/"),
      client.get("/mentors/"),
    ]);

    const [departmentsResult, managersResult, supervisorsResult, mentorsResult] =
      results;

    setData({
      departments:
        departmentsResult.status === "fulfilled"
          ? departmentsResult.value.data
          : [],
      managers:
        managersResult.status === "fulfilled" ? managersResult.value.data : [],
      supervisors:
        supervisorsResult.status === "fulfilled"
          ? supervisorsResult.value.data
          : [],
      mentors: mentorsResult.status === "fulfilled" ? mentorsResult.value.data : [],
    });

    const failedRequest = results.find((result) => result.status === "rejected");
    if (failedRequest) setError(getErrorMessage(failedRequest.reason));
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    ...data,
    loading,
    error,
    reload: load,
  };
}
