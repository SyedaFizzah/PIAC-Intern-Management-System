import { useCallback, useEffect, useState } from "react";
import client from "../api/client";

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
