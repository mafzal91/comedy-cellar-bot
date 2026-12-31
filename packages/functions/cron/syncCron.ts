import { formatInTimeZone } from "date-fns-tz";
import { handleLineUp } from "@core/handleLineUp";
import { handleShowDetails } from "@core/handleShowDetails";
import { sendEmail } from "@core/email";
import { sleep } from "@core/common/sleep";

const IS_ACTIVE = process.env.IS_ACTIVE === "1";
const IS_CRON = process.env.IS_CRON === "1";
const MAX_RETRIES = 3;
const RETRY_DELAY = 5000; // 5 seconds

async function withRetry<T>(
  operation: () => Promise<T>,
  operationName: string,
  maxRetries = MAX_RETRIES,
  delay = RETRY_DELAY,
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      console.error(
        `Attempt ${attempt}/${maxRetries} failed for ${operationName}:`,
        error.message,
      );

      if (attempt < maxRetries) {
        await sleep(delay * attempt); // Exponential backoff
        continue;
      }
    }
  }

  throw lastError!;
}

export async function handler() {
  if (!IS_ACTIVE && IS_CRON) {
    return;
  }

  const date = formatInTimeZone(new Date(), "America/New_York", "yyyy-MM-dd");
  try {
    console.log("fetching", date);

    const results = await Promise.allSettled([
      withRetry(() => {
        return handleShowDetails({ date, scheduled: IS_CRON });
      }, `handleShowDetails for date ${date}`),
      withRetry(() => {
        return handleLineUp({ date });
      }, `handleLineUp for date ${date}`),
    ]);

    // Check if any operations failed
    const failures = results.filter((result) => result.status === "rejected");

    if (failures.length > 0) {
      const errors = failures.map((f) => (f as PromiseRejectedResult).reason);
      throw new Error(`Operations failed:\n${errors.join("\n")}`);
    }
  } catch (e) {
    const errorMessage = `There was an error in the syncCron: ${e.message}\n\nStack Trace:\n${e.stack}`;

    await sendEmail({
      subject: "Sync Show Cron",
      message: errorMessage,
    }).catch((e) => console.error(e));
  }

  return {};
}
