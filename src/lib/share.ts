// Turns a slide into a 1080x1920 picture and hands it to the phone's share sheet (or saves it on a computer).
export async function snapshot(el: HTMLElement): Promise<Blob> {
  const { toBlob } = await import("html-to-image");
  await document.fonts.ready;
  // a slow picture must not keep the share button waiting forever
  const loaded = Promise.all([...el.querySelectorAll("img")].map((i) => i.decode().catch(() => {})));
  await Promise.race([loaded, new Promise((r) => setTimeout(r, 3000))]);
  await new Promise((r) => setTimeout(r, 200)); // the globe draws itself on the next frames
  const opts = { pixelRatio: 1080 / 405, width: 405, height: 720 };
  // Safari leaves pictures out of the first render
  if (/^((?!chrome|android).)*safari/i.test(navigator.userAgent)) await toBlob(el, opts).catch(() => null);
  const blob = await toBlob(el, opts);
  if (!blob) throw new Error("No picture");
  return blob;
}

const touch = () => window.matchMedia("(pointer: coarse)").matches;

/** "again" = the phone wants a fresh tap before it opens the share sheet. */
export async function sendPicture(blob: Blob, name: string): Promise<"done" | "again"> {
  const file = new File([blob], name, { type: "image/png" });
  if (touch() && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "done";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "done"; // they closed the sheet
      if ((e as Error).name === "NotAllowedError") return "again";
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return "done";
}
