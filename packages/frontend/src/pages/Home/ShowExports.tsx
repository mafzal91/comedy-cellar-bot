import { useState, useEffect } from "preact/hooks";
import {
  calendarExport,
  durationNote,
  type ExportProps,
} from "./calendarExport";
import { lineupGraphic } from "./lineupGraphic";

const action =
  "cursor-pointer rounded-full border border-line px-3 py-1.5 font-semibold text-sm text-text hover:bg-brand hover:text-ink";
function Graphic({ show, address, lineUp }: ExportProps) {
  const [image, setImage] = useState<{ url: string; file: File }>();
  const [error, setError] = useState("");
  useEffect(() => {
    let disposed = false,
      url = "";
    setImage(undefined);
    setError("");
    document.fonts.ready
      .then(() => lineupGraphic({ show, address, lineUp }))
      .then((file) => {
        if (disposed) return;
        url = URL.createObjectURL(file);
        setImage({ file, url });
      })
      .catch(() => {
        if (!disposed)
          setError("Couldn’t create the graphic. Close and reopen to retry.");
      });
    return () => {
      disposed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [show, address, lineUp]);
  async function share() {
    if (!image) return;
    try {
      await navigator.share({ files: [image.file] });
      setError("");
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError"))
        setError("Sharing failed. Download the PNG to share it manually.");
    }
  }
  return (
    <div className="mt-3 flex flex-wrap items-center gap-3">
      {image ? (
        <>
          <img
            src={image.url}
            alt="Preview of the show date, venue and scheduled lineup"
            width={216}
            height={270}
            className="max-w-full rounded-lg"
          />
          <a href={image.url} download={image.file.name} className={action}>
            Download PNG
          </a>
          {navigator.canShare?.({ files: [image.file] }) && (
            <button type="button" className={action} onClick={share}>
              Share image
            </button>
          )}
        </>
      ) : (
        !error && <span role="status">Preparing image…</span>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
export function ShowExports(props: ExportProps) {
  const [open, setOpen] = useState(false);
  const links = calendarExport(props);
  return (
    <div className="my-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-bold">Add to calendar</span>
      <a
        className={action}
        target="_blank"
        rel="noopener noreferrer"
        href={links.google}
      >
        Google
      </a>
      <a
        className={action}
        download={`cellar-${props.show.id}.ics`}
        href={links.ics}
      >
        Apple (.ics)
      </a>
      <a
        className={action}
        target="_blank"
        rel="noopener noreferrer"
        href={links.outlook}
      >
        Outlook
      </a>
      <span className="text-xs text-muted">{durationNote}</span>
      <div className="w-full">
        <button
          type="button"
          aria-expanded={open}
          className={action}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide graphic" : "Share lineup"}
        </button>
        {open && <Graphic {...props} />}
      </div>
    </div>
  );
}
