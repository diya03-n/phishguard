import React, { useState, useRef, useCallback } from "react";
import jsQR from "jsqr";
import { useScanUrl } from "@workspace/api-client-react";
import {
  Upload,
  QrCode,
  Link,
  AlertCircle,
  Shield,
  ArrowRight,
  RotateCcw,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { VerdictBadge } from "@/components/verdict-badge";

type DecodeState =
  | { status: "idle" }
  | { status: "decoding" }
  | { status: "no_qr" }
  | { status: "decoded"; url: string; imageDataUrl: string };

function decodeQRFromFile(file: File): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) { resolve(null); return; }
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = jsQR(imageData.data, imageData.width, imageData.height);
      URL.revokeObjectURL(objectUrl);
      resolve(code ? code.data : null);
    };
    img.onerror = () => { URL.revokeObjectURL(objectUrl); resolve(null); };
    img.src = objectUrl;
  });
}

export default function QrScannerPage() {
  const [decodeState, setDecodeState] = useState<DecodeState>({ status: "idle" });
  const [dragOver, setDragOver] = useState(false);
  const [meterValue, setMeterValue] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { mutate: scanUrl, isPending, data: result, error, reset } = useScanUrl();

  const processFile = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) return;

    const imageDataUrl = await new Promise<string>((res) => {
      const reader = new FileReader();
      reader.onload = (e) => res(e.target?.result as string);
      reader.readAsDataURL(file);
    });

    setDecodeState({ status: "decoding" });
    reset();
    setMeterValue(0);

    const url = await decodeQRFromFile(file);
    if (!url) {
      setDecodeState({ status: "no_qr" });
      return;
    }
    setDecodeState({ status: "decoded", url, imageDataUrl });

    // Auto-run phishing scan
    scanUrl(
      { data: { url } },
      { onSuccess: (data) => setTimeout(() => setMeterValue(data.riskScore), 100) }
    );
  }, [scanUrl, reset]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const handleReset = () => {
    setDecodeState({ status: "idle" });
    setMeterValue(0);
    reset();
  };

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight uppercase border-b border-border pb-4">
          QR Code Fraud Detection
        </h1>
        <p className="text-muted-foreground">
          Upload a QR code image to extract its embedded URL and run an instant phishing analysis.
        </p>
      </div>

      {/* Upload zone */}
      {decodeState.status === "idle" || decodeState.status === "no_qr" ? (
        <Card className="border-primary/20 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
          <CardContent className="p-0">
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={handleDrop}
              className={`relative cursor-pointer transition-all duration-200 rounded-lg border-2 border-dashed p-12 flex flex-col items-center justify-center gap-4 text-center
                ${dragOver
                  ? "border-primary bg-primary/5 scale-[1.01]"
                  : "border-border hover:border-primary/50 hover:bg-muted/30"
                }`}
            >
              <div className={`p-5 rounded-full transition-colors ${dragOver ? "bg-primary/15" : "bg-muted"}`}>
                <QrCode className={`w-10 h-10 transition-colors ${dragOver ? "text-primary" : "text-muted-foreground"}`} />
              </div>
              <div>
                <p className="font-bold text-lg uppercase tracking-wide">
                  {dragOver ? "Release to scan" : "Drop QR code here"}
                </p>
                <p className="text-muted-foreground text-sm mt-1">
                  or click to browse — PNG, JPG, WebP supported
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <div className="h-px flex-1 bg-border w-16" />
                <Upload className="w-3 h-3" />
                <div className="h-px flex-1 bg-border w-16" />
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          </CardContent>

          {decodeState.status === "no_qr" && (
            <div className="px-6 pb-6">
              <div className="p-4 bg-warning/10 border border-warning/20 text-warning rounded flex items-start gap-3">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold uppercase">No QR Code Detected</div>
                  <div className="text-sm opacity-90 mt-0.5">
                    The uploaded image did not contain a readable QR code. Try a clearer, higher-contrast image.
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>
      ) : null}

      {/* Decoding state */}
      {decodeState.status === "decoding" && (
        <Card className="border-primary/20">
          <CardContent className="p-12 flex flex-col items-center gap-4">
            <div className="p-4 rounded-full bg-primary/10 animate-pulse">
              <QrCode className="w-10 h-10 text-primary" />
            </div>
            <p className="uppercase font-bold tracking-widest text-primary animate-pulse">
              Decoding QR Code...
            </p>
          </CardContent>
        </Card>
      )}

      {/* Decoded + scanning */}
      {decodeState.status === "decoded" && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
          {/* QR preview + extracted URL */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="flex items-center justify-center p-4">
              <img
                src={decodeState.imageDataUrl}
                alt="Uploaded QR code"
                className="max-h-48 rounded border border-border object-contain"
              />
            </Card>

            <Card className="md:col-span-2">
              <CardHeader className="pb-2">
                <CardTitle className="text-xs font-normal text-muted-foreground uppercase">
                  Extracted URL from QR Code
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded border border-border">
                  <Link className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="font-mono text-sm break-all">{decodeState.url}</span>
                </div>

                {isPending && (
                  <div className="flex items-center gap-3 text-primary text-sm animate-pulse">
                    <Shield className="w-4 h-4" />
                    <span className="uppercase tracking-wider">Analyzing for threats...</span>
                  </div>
                )}

                {result && !isPending && (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <CheckCircle className="w-4 h-4 text-success" />
                      <span>Analysis complete</span>
                    </div>
                    <VerdictBadge verdict={result.verdict} />
                  </div>
                )}

                {error && (
                  <div className="flex items-center gap-2 text-destructive text-sm">
                    <XCircle className="w-4 h-4" />
                    <span>Scan failed — the extracted URL may be malformed.</span>
                  </div>
                )}

                <Button variant="outline" size="sm" onClick={handleReset} className="gap-2">
                  <RotateCcw className="w-3 h-3" />
                  Scan Another QR Code
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Results */}
          {result && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="md:col-span-2">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-sm font-normal text-muted-foreground uppercase flex justify-between items-center">
                      <span>Target Information</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(result.scannedAt).toLocaleTimeString()}
                      </span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                      <div className="space-y-1 overflow-hidden">
                        <div className="text-xl font-bold truncate" title={result.domain}>{result.domain}</div>
                        <div className="text-sm text-muted-foreground truncate" title={result.url}>{result.url}</div>
                      </div>
                      <VerdictBadge verdict={result.verdict} className="text-lg px-4 py-2 shrink-0" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="uppercase text-muted-foreground">Threat Score</span>
                        <span className="font-bold font-mono">{result.riskScore} / 100</span>
                      </div>
                      <Progress
                        value={meterValue}
                        className="h-3 bg-muted"
                        indicatorClassName={`transition-all duration-1000 ease-out ${
                          result.riskScore < 30 ? "bg-success" : result.riskScore < 70 ? "bg-warning" : "bg-destructive"
                        }`}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card className="flex flex-col justify-center items-center p-6 text-center space-y-4">
                  <div className={`p-4 rounded-full ${
                    result.verdict === "safe" ? "bg-success/10 text-success" :
                    result.verdict === "suspicious" ? "bg-warning/10 text-warning" :
                    "bg-destructive/10 text-destructive"
                  }`}>
                    <Shield className="w-12 h-12" />
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground uppercase">Source</div>
                    <div className="font-bold text-lg">QR CODE</div>
                  </div>
                </Card>
              </div>

              {/* Indicator list */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm font-normal text-muted-foreground uppercase">
                    Detection Indicators
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {result.indicators.length > 0 ? (
                    <div className="space-y-4">
                      {result.indicators.map((ind, i) => (
                        <div
                          key={i}
                          className="flex items-start gap-4 p-4 rounded bg-muted/50 border border-border animate-in fade-in slide-in-from-left-4"
                          style={{ animationDelay: `${i * 80}ms`, animationFillMode: "backwards" }}
                        >
                          <div className="pt-0.5">
                            {ind.triggered ? (
                              <AlertCircle className={`w-5 h-5 ${
                                ind.severity === "high" ? "text-destructive" :
                                ind.severity === "medium" ? "text-warning" : "text-primary"
                              }`} />
                            ) : (
                              <div className="w-5 h-5 rounded-full border-2 border-muted" />
                            )}
                          </div>
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                              <span className={`font-bold ${ind.triggered ? "" : "text-muted-foreground"}`}>
                                {ind.name}
                              </span>
                              {ind.triggered && (
                                <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded-sm border ${
                                  ind.severity === "high" ? "border-destructive/30 text-destructive" :
                                  ind.severity === "medium" ? "border-warning/30 text-warning" :
                                  "border-primary/30 text-primary"
                                }`}>
                                  {ind.severity} severity
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">{ind.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 text-center text-muted-foreground border border-dashed border-border rounded">
                      No indicators available for this scan.
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button variant="outline" onClick={handleReset} className="gap-2">
                  <RotateCcw className="w-4 h-4" />
                  Scan Another QR Code
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* How it works */}
      {decodeState.status === "idle" && (
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-xs text-muted-foreground uppercase">How It Works</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { step: "01", icon: Upload, title: "Upload QR Image", desc: "Drag or paste any QR code image — screenshots, photos, PDFs work too." },
                { step: "02", icon: QrCode, title: "URL Extraction", desc: "The QR code is decoded client-side to extract the embedded destination URL." },
                { step: "03", icon: Shield, title: "Threat Analysis", desc: "The URL runs through 15 phishing detection checks and receives a 0–100 risk score." },
              ].map(({ step, icon: Icon, title, desc }) => (
                <div key={step} className="flex gap-4">
                  <div className="text-3xl font-bold text-primary/20 font-mono shrink-0">{step}</div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-primary" />
                      <span className="font-bold uppercase text-sm">{title}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
