"use client";
import { useState, useRef, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { QrCode, Copy, Download, ExternalLink } from "lucide-react";

interface ShareQRModalProps {
  slug: string;
  formTitle: string;
  trigger?: React.ReactNode;
}

export function ShareQRModal({ slug, formTitle, trigger }: ShareQRModalProps) {
  const [open, setOpen] = useState(false);
  const qrRef = useRef<HTMLDivElement>(null);
  const formUrl = typeof window !== "undefined"
    ? `${window.location.origin}/f/${slug}`
    : `/f/${slug}`;

  const copyLink = useCallback(() => {
    navigator.clipboard.writeText(formUrl);
    toast.success("Link copied to clipboard!");
  }, [formUrl]);

  const downloadQR = useCallback(() => {
    const svgElement = qrRef.current?.querySelector("svg");
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();

    img.onload = () => {
      canvas.width = 1024;
      canvas.height = 1024;
      ctx!.fillStyle = "#ffffff";
      ctx!.fillRect(0, 0, 1024, 1024);
      ctx!.drawImage(img, 0, 0, 1024, 1024);
      const url = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${slug}-qr-code.png`;
      link.href = url;
      link.click();
    };

    img.src = "data:image/svg+xml;base64," + btoa(svgData);
  }, [slug]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="h-8 rounded-lg text-xs font-medium">
            <QrCode className="h-3.5 w-3.5 mr-1" /> QR Code
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">Share &quot;{formTitle}&quot;</DialogTitle>
          <DialogDescription className="text-sm text-slate-500">
            Share this form via link or QR code.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 pt-2">
          {/* QR Code */}
          <div className="flex flex-col items-center gap-4">
            <div
              ref={qrRef}
              className="p-6 bg-white rounded-2xl border-2 border-slate-100 shadow-sm"
            >
              <QRCodeSVG
                value={formUrl}
                size={200}
                bgColor="#ffffff"
                fgColor="#0f172a"
                level="H"
                includeMargin={false}
              />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={downloadQR}
              className="rounded-xl text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5 mr-1.5" /> Download QR Code
            </Button>
          </div>

          {/* Link */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Share Link
            </label>
            <div className="flex gap-2">
              <Input
                value={formUrl}
                readOnly
                className="rounded-xl text-sm bg-slate-50 font-mono"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <Button
                variant="outline"
                size="icon"
                onClick={copyLink}
                className="rounded-xl shrink-0"
              >
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1 rounded-xl text-sm font-semibold"
              onClick={copyLink}
            >
              <Copy className="h-3.5 w-3.5 mr-1.5" /> Copy Link
            </Button>
            <Button
              className="flex-1 rounded-xl text-sm font-semibold"
              asChild
            >
              <a href={formUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5 mr-1.5" /> Open Form
              </a>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
