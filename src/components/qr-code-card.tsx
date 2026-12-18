import { Download, ExternalLink, Printer, Share2 } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function QrCodeCard({ shopName, shopUrl }: { shopName: string; shopUrl: string }) {
  const [image, setImage] = useState("");

  useEffect(() => {
    void QRCode.toDataURL(shopUrl, { width: 760, margin: 2, errorCorrectionLevel: "H", color: { dark: "#211D1E", light: "#F5F0E8" } }).then(setImage).catch(() => toast.error("The QR code could not be created."));
  }, [shopUrl]);

  function download() {
    if (!image) return;
    const link = document.createElement("a");
    link.href = image;
    link.download = `${shopName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-aara-insights-qr.png`;
    link.click();
  }

  async function copy() {
    await navigator.clipboard.writeText(shopUrl);
    toast.success("Public shop link copied.");
  }

  async function share() {
    if (navigator.share) {
      await navigator.share({ title: `${shopName} on AARA INSIGHTS`, url: shopUrl });
      return;
    }
    await copy();
  }

  return <section className="border border-border bg-card p-5 sm:p-7">
    <div className="grid gap-7 md:grid-cols-[minmax(180px,230px)_1fr] md:items-center">
      <div className="border border-gold bg-background p-3">{image ? <img src={image} alt={`QR code for ${shopName}`} className="aspect-square w-full" /> : <div className="aspect-square w-full" aria-label="Preparing shop QR code" />}</div>
      <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-gold">Public shop QR</p><h2 className="mt-2 text-3xl text-primary">{shopName}</h2><p className="mt-2 break-all text-sm text-muted-foreground">{shopUrl}</p><p className="mt-4 text-sm text-muted-foreground">Customers can scan this QR code with any camera or QR scanner to browse your published products without signing in.</p>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={download}><Download /> Download</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => window.print()}><Printer /> Print</Button>
          <Button type="button" size="icon" variant="outline" aria-label="Copy shop link" title="Copy shop link" onClick={() => void copy()}><ExternalLink /></Button>
          <Button type="button" size="icon" variant="outline" aria-label="Share shop link" title="Share shop link" onClick={() => void share()}><Share2 /></Button>
        </div>
      </div>
    </div>
  </section>;
}