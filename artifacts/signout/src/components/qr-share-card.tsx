import { useRef } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, QrCode, Lock } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface QrShareCardProps {
  username: string;
  isPremium: boolean;
  qrFgColor?: string;
}

export function QrShareCard({ username, isPremium, qrFgColor = "#1e3a5f" }: QrShareCardProps) {
  const canvasRef = useRef<HTMLDivElement>(null);
  const boardUrl = `${window.location.origin}/@${username}`;

  function handleDownload() {
    const canvas = canvasRef.current?.querySelector("canvas");
    if (!canvas) return;

    const padding = 24;
    const size = canvas.width + padding * 2;
    const output = document.createElement("canvas");
    output.width = size;
    output.height = size;
    const ctx = output.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(canvas, padding, padding);

    const link = document.createElement("a");
    link.download = `${username}-qr-code.png`;
    link.href = output.toDataURL("image/png");
    link.click();
  }

  if (!isPremium) {
    return (
      <div className="max-w-2xl mx-auto w-full">
        <Card className="border-border/40 bg-card/60">
          <CardContent className="p-6 flex items-center gap-4">
            <div className="flex-shrink-0 w-10 h-10 rounded-full bg-muted flex items-center justify-center">
              <Lock className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">QR Code Sharing</p>
              <p className="text-sm text-muted-foreground">
                Upgrade to Premium to unlock QR Code sharing.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto w-full">
      <Card className="border-amber-300/50 bg-amber-50/40 dark:bg-amber-950/10 shadow-md overflow-hidden">
        <div className="h-1 w-full bg-gradient-to-r from-amber-300/40 via-amber-500/80 to-amber-300/40" />
        <CardContent className="p-6 md:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div
              ref={canvasRef}
              className="flex-shrink-0 p-3 bg-white rounded-xl shadow-sm border border-amber-200/60"
            >
              <QRCodeCanvas
                value={boardUrl}
                size={148}
                bgColor="#ffffff"
                fgColor={qrFgColor}
                level="M"
                marginSize={0}
              />
            </div>

            <div className="flex flex-col items-center sm:items-start gap-3 text-center sm:text-left">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-amber-600 flex-shrink-0" />
                <h3 className="text-lg font-serif font-semibold text-amber-700 dark:text-amber-400">
                  Share Your Board
                </h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Scan or download this QR code to share your sign-out board.
              </p>
              <p className="text-xs text-muted-foreground/70 font-mono break-all hidden sm:block">
                {boardUrl}
              </p>
              <Button
                onClick={handleDownload}
                size="sm"
                className="gap-2 bg-amber-500 hover:bg-amber-600 text-white mt-1"
              >
                <Download className="h-4 w-4" />
                Download QR Code
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
