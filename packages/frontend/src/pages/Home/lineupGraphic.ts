import { names, room, type ExportProps } from "./calendarExport";

export type GraphicProps = ExportProps & { partySize?: number };

export function lineupGraphic({
  show,
  lineUp,
  address,
  partySize,
}: GraphicProps) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  const yellow = "#F3C44C",
    ink = "#1A1714",
    cream = "#FBF6EC";
  const date = new Date(show.timestamp * 1000);
  const format = (options: Intl.DateTimeFormatOptions) =>
    date.toLocaleString("en-US", { ...options, timeZone: "America/New_York" });
  function label(
    value: string,
    y: number,
    font: string,

    max = 868,
  ) {
    ctx!.fillStyle = ink;
    ctx!.font = font;
    ctx!.fillText(value, 540, y, max);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = cream;
  ctx.fillRect(40, 40, 1000, 1270);
  ctx.fillStyle = yellow;
  ctx.fillRect(40, 40, 1000, 285);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.strokeRect(60, 60, 960, 1230);
  ctx.fillStyle = ink;
  for (const x of [90, 990]) {
    for (let y = 92; y < 305; y += 34) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  label("N E W   Y O R K   C I T Y", 114, "bold 30px monospace");
  label("COMEDY CELLAR", 222, '154px "Bebas Neue", Impact, sans-serif', 832);
  if (partySize) {
    label(
      `We’ve got a reservation for ${partySize}`,
      403,
      "bold 58px Archivo, sans-serif",
    );
  }
  label(
    format({
      weekday: "long",
      month: "short",
      day: "numeric",
      year: "numeric",
    }).toUpperCase(),
    partySize ? 487 : 392,
    "bold 40px monospace",
  );
  label(
    format({ hour: "numeric", minute: "2-digit", timeZoneName: "short" }),
    partySize ? 575 : 485,
    "bold 94px Archivo, sans-serif",
  );
  ctx.beginPath();
  const divider = partySize ? 650 : 563;
  ctx.moveTo(115, divider);
  ctx.lineTo(965, divider);
  ctx.stroke();
  const comics = names(lineUp);
  const rows = comics.length ? comics : ["Lineup to be announced"];
  const step = Math.min(97, (1063 - divider) / rows.length);
  rows.forEach((name, index) =>
    label(
      name,
      (divider + 1083) / 2 + (index - (rows.length - 1) / 2) * step,
      `bold ${Math.floor(step * 0.8)}px Archivo, sans-serif`,
    ),
  );
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(55, 1100);
  ctx.lineTo(1025, 1100);
  ctx.stroke();
  for (const x of [40, 1040]) {
    ctx.beginPath();
    ctx.arc(x, 1100, 45, 0, Math.PI * 2);
    ctx.fill();
  }
  label(room(show), 1161, "bold 50px Archivo, sans-serif");
  label(address || "New York, NY", 1216, "30px monospace");
  label(
    "LINEUP SUBJECT TO CHANGE   •   NOT A TICKET",
    1261,
    "bold 24px monospace",
  );
  return new Promise<File>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(
              new File(
                [blob],
                `cellar-${partySize ? "reservation-" : ""}${show.id}.png`,
                {
                  type: "image/png",
                },
              ),
            )
          : reject(new Error("PNG unavailable")),
      "image/png",
    ),
  );
}
