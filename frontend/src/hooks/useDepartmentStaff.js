import { useCallback, useEffect, useState } from "react";
import client from "../api/client";

const INITIAL_DATA = {
  departments: [],
  staff: [],
};

function getErrorMessage(error) {
  const detail = error.response?.data?.detail;
  return typeof detail === "string"
    ? detail
    : "Department staff records could not be loaded.";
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
      client.get("/department-staff/"),
    ]);

    const [departmentsResult, staffResult] = results;

    setData({
      departments:
        departmentsResult.status === "fulfilled"
          ? departmentsResult.value.data
          : [],
      staff:
        staffResult.status === "fulfilled"
          ? staffResult.value.data
          : [],
    });

    const failed = results.find((result) => result.status === "rejected");
    if (failed) setError(getErrorMessage(failed.reason));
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
