import axios from "axios";
import UserAgent from "user-agents";

const baseURL = "https://www.comedycellar.com";

const axiosInstance = axios.create({
  baseURL,
  maxBodyLength: Infinity,
  headers: {
    "content-type": "application/json",
    "User-Agent": new UserAgent().toString(),
    "x-code-localize":
      "c52b87a6afa393757ae0b3d7b567123cffbaab341dc28426277eacc7c97c8b4e.MTcyNjE4ODAzNy03MS4xODMuMjQ5LjExMQ==",
    "x-page-creation": +new Date(),
  },
});

export { axiosInstance as requester };

// Only fixed labels enter the logs. Never include reservation payloads, headers,
// query parameters or raw Axios errors.
function monitor(url: string | undefined, status: number | "network") {
  const source =
    process.env.CELLAR_SOURCE === "availability"
      ? "availability"
      : process.env.IS_CRON === "1"
        ? "scheduled"
        : "visitor";
  const endpoint =
    url === "/reservations/api/getShows"
      ? "shows"
      : url === "/lineup/api/"
        ? "lineup"
        : url === "/reservations/api/addReservation"
          ? "reservation"
          : "other";
  console.info(
    JSON.stringify({ event: "cellar_request", source, endpoint, status }),
  );
}

axiosInstance.interceptors.response.use(
  (response) => {
    monitor(response.config.url, response.status);
    return response;
  },
  (error) => {
    monitor(error.config?.url, error.response?.status ?? "network");
    return Promise.reject(error);
  },
);
