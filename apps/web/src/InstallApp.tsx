import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { Button, Modal } from "./ui";

type InstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

function installed() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function InstallApp() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [isInstalled, setInstalled] = useState(installed);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const done = () => {
      setPrompt(null);
      setInstalled(true);
      setOpen(false);
    };
    const media = window.matchMedia("(display-mode: standalone)");
    const changed = () => setInstalled(installed());
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    media.addEventListener("change", changed);
    return () => {
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", done);
      media.removeEventListener("change", changed);
    };
  }, []);
  if (isInstalled) return null;
  const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent);
  const appleDesktop = /Macintosh/.test(navigator.userAgent);
  return (
    <>
      <Button
        variant="ghost"
        className="install-trigger"
        aria-label="Install app"
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        <Download size={16} /> <span>Install app</span>
      </Button>
      {open && (
        <Modal
          title="Install Budget Gremlin"
          description="Open your household from your device's app screen."
          onClose={() => setOpen(false)}
        >
          {prompt ? (
            <>
              <p>Your browser is ready to install Budget Gremlin.</p>
              <Button
                disabled={busy}
                onClick={async () => {
                  if (!prompt) return;
                  setBusy(true);
                  try {
                    await prompt.prompt();
                    const choice = await prompt.userChoice;
                    setPrompt(null);
                    if (choice.outcome === "accepted") setOpen(false);
                    else
                      setMessage(
                        "You can install it later from your browser menu.",
                      );
                  } catch {
                    setMessage("Use your browser menu to install the app.");
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                Install on this device
              </Button>
            </>
          ) : appleMobile ? (
            <p>
              In Safari, tap Share, then <strong>Add to Home Screen</strong> and
              Add. On newer iOS versions, choose{" "}
              <strong>Open as Web App</strong> if offered.
            </p>
          ) : appleDesktop ? (
            <p>
              In Safari, choose <strong>File → Add to Dock</strong>. In Chrome
              or Edge, use the Install icon in the address bar or the browser
              menu.
            </p>
          ) : (
            <p>
              Use your browser's Install app command in the address bar or
              browser menu.
            </p>
          )}
          <p className="muted">
            Use this device's trusted private HTTPS address and connect to your
            home network or VPN. Sign in normally after opening the installed
            app.
          </p>
          {message && <p role="status">{message}</p>}
        </Modal>
      )}
    </>
  );
}
