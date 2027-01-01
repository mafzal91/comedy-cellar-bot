import { dbCreds, emailSecrets } from "./secrets";
import { email } from "./email";

// This cron scans for new shows
new sst.aws.Cron("Cron", {
  job: {
    handler: "packages/functions/cron/newShowCron.handler",
    link: [dbCreds.dbUrl, ...Object.values(emailSecrets), email],
    environment: {
      IS_ACTIVE: $app.stage === "prod" ? "1" : "0",
      IS_CRON: "1",
    },
  },
  schedule: "cron(0 0/6 * * ? *)",
});

// This cron syncs existing shows
new sst.aws.Cron("SyncCron", {
  job: {
    handler: "packages/functions/cron/syncCron.handler",
    link: [dbCreds.dbUrl, ...Object.values(emailSecrets), email],
    environment: {
      IS_ACTIVE: $app.stage === "prod" ? "1" : "0",
      IS_CRON: "1",
    },
  },
  schedule: "cron(0 0/1 * * ? *)",
});

// One cron tick drives every batched subscriber-notification job (new shows
// and new comics) via a single Lambda invocation. notificationCron.handler
// runs each job independently in its own try/catch — see
// packages/functions/cron/notificationCron.ts.
new sst.aws.Cron("NotificationCron", {
  job: {
    handler: "packages/functions/cron/notificationCron.handler",
    link: [dbCreds.dbUrl, ...Object.values(emailSecrets), email],
    environment: {
      IS_ACTIVE: $app.stage === "prod" ? "1" : "0",
      IS_CRON: "1",
    },
  },
  schedule: "cron(0/15 * * * ? *)",
});

// This cron emails subscribers when a comic they follow is booked on a show
// that still has capacity.
new sst.aws.Cron("ComicNotificationCron", {
  job: {
    handler: "packages/functions/cron/comicNotificationCron.handler",
    link: [dbCreds.dbUrl, ...Object.values(emailSecrets), email],
    environment: {
      IS_ACTIVE: $app.stage === "prod" ? "1" : "0",
      IS_CRON: "1",
    },
  },
  schedule: "cron(0/15 * * * ? *)",
});

// Only scheduled reads write history. Visitor traffic never triggers samples.
if ($app.stage === "prod" && process.env.ENABLE_AVAILABILITY_POLLING === "1") {
  new sst.aws.Cron("AvailabilityCron", {
    job: {
      handler: "packages/functions/cron/availabilityCron.handler",
      link: [dbCreds.dbUrl],
      environment: { CELLAR_SOURCE: "availability" },
      timeout: "45 seconds",
    },
    // Stagger away from the hourly sync and discovery jobs.
    schedule: "cron(10,40 * * * ? *)",
  });
}
