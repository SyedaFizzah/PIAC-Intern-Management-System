import { useCallback, useEffect, useState } from "react";
import client from "../api/client";

const INITIAL_OPTIONS = {
  universities: [],
  disciplines: [],
  skills: [],
};

export function useInternFormOptions() {
  const [options, setOptions] = useState(INITIAL_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const { data } = await client.get("/interns/form-options");
      setOptions({
        universities: data.universities || [],
        disciplines: data.disciplines || [],
        skills: data.skills || [],
      });
    } catch (requestError) {
      const detail = requestError.response?.data?.detail;
      setError(
        typeof detail === "string"
          ? detail
          : "Could not load saved university, discipline and skill options."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    ...options,
    loading,
    error,
    reload: load,
  };
}
