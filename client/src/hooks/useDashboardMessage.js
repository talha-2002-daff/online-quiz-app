import { useEffect, useState } from "react";
import api, { getErrorMessage } from "../api/client.js";

export default function useDashboardMessage(role) {
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(
    function loadDashboard() {
      let active = true;
      api
        .get(`/dashboard/${role}`)
        .then(function onSuccess({ data }) {
          if (active) setMessage(data.message);
        })
        .catch(function onError(err) {
          if (active && err.response?.status !== 401) setError(getErrorMessage(err));
        });
      return function cancel() {
        active = false;
      };
    },
    [role]
  );

  return { message, error };
}
