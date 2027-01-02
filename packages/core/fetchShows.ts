import { requester } from "./requester";
import { ApiResponse } from "../types/api";

export const fetchShows = async (
  date: string,
  options?: { timeout: number; maxRedirects: number },
): Promise<ApiResponse.GetShowsResponse["data"]["showInfo"]> => {
  const data = JSON.stringify({
    date,
  });

  const res = await requester.post("/reservations/api/getShows", data, options);
  const responseData = res.data as ApiResponse.GetShowsResponse;
  return responseData.data.showInfo;
};
