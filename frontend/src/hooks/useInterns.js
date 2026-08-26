import { useCallback, useEffect, useRef, useState } from "react";
import client from "../api/client";

// Existing full-list hook is intentionally preserved because Department Staff
// and document pages still depend on an array containing all interns.
export function useInterns() {
  const [interns, setInterns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await client.get("/interns");
      setInterns(response.data);
    } catch (loadError) {
      const detail = loadError.response?.data?.detail;
      setError(
        typeof detail === "string" ? detail : "Intern records could not be loaded."
      );
      setInterns([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { interns, loading, error, reload: load };
}

export function useDashboardInterns({
  search = "",
  gender = "",
  department = "",
  university = "",
  sort = "newest",
  page = 1,
  pageSize = 25,
}) {
  const [data, setData] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: pageSize,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requestIdRef = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError("");

    try {
      const response = await client.get("/interns/dashboard", {
        params: {
          search: search || undefined,
          gender: gender || undefined,
          department: department || undefined,
          university: university || undefined,
          sort,
          page,
          page_size: pageSize,
        },
      });

      if (requestId === requestIdRef.current) {
        setData(response.data);
      }
    } catch (loadError) {
      if (requestId === requestIdRef.current) {
        const detail = loadError.response?.data?.detail;
        setError(
          typeof detail === "string"
            ? detail
            : "Intern records could not be loaded."
        );
        setData({
          items: [],
          total: 0,
          page,
          page_size: pageSize,
          pages: 0,
        });
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [search, gender, department, university, sort, page, pageSize]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    interns: data.items,
    total: data.total,
    page: data.page,
    pageSize: data.page_size,
    pages: data.pages,
    loading,
    error,
    reload: load,
  };
}

export function useDashboardFilterOptions() {
  const [options, setOptions] = useState({
    departments: [],
    genders: [],
    universities: [],
  });

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await client.get("/interns/dashboard/options");
        if (active) setOptions(response.data);
      } catch {
        // The dashboard can still search/sort if option loading fails.
      }
    }

    load();
    return () => {
      active = false;
    };
  }, []);

  return options;
}
