import React, { useState } from "react";
import { useScanUrl } from "@workspace/api-client-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Search, Shield, AlertCircle, ArrowRight, ServerCrash, Clock } from "lucide-react";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { VerdictBadge } from "@/components/verdict-badge";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const scanSchema = z.object({
  url: z.string().url("Please enter a valid URL (e.g., https://example.com)"),
});

type ScanFormValues = z.infer<typeof scanSchema>;

export default function ScannerPage() {
  const { mutate: scanUrl, isPending, data: result, error } = useScanUrl();
  const [meterValue, setMeterValue] = useState(0);

  const form = useForm<ScanFormValues>({
    resolver: zodResolver(scanSchema),
    defaultValues: { url: "" },
  });

  function onSubmit(values: ScanFormValues) {
    setMeterValue(0);
    scanUrl(
      { data: { url: values.url } },
      {
        onSuccess: (data) => {
          // Animate the meter
          setTimeout(() => setMeterValue(data.riskScore), 100);
        }
      }
    );
  }

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8 animate-in fade-in duration-500">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight uppercase border-b border-border pb-4">URL Analysis Engine</h1>
        <p className="text-muted-foreground">Submit a URL for deep inspection and threat analysis.</p>
      </div>

      <Card className="border-primary/20 shadow-[0_0_15px_rgba(0,0,0,0.5)]">
        <CardContent className="p-6">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col md:flex-row gap-4">
              <FormField
                control={form.control}
                name="url"
                render={({ field }) => (
                  <FormItem className="flex-1">
                    <FormControl>
                      <div className="relative">
                        <Search className="absolute left-3 top-3 h-5 w-5 text-muted-foreground" />
                        <Input 
                          placeholder="https://suspect-domain.com" 
                          className="pl-10 py-6 text-lg font-mono bg-background border-border focus-visible:ring-primary focus-visible:border-primary"
                          {...field} 
                        />
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button 
                type="submit" 
                disabled={isPending} 
                size="lg"
                className="py-6 px-8 uppercase font-bold tracking-wider"
              >
                {isPending ? "Scanning..." : "Initiate Scan"}
                {!isPending && <ArrowRight className="ml-2 w-5 h-5" />}
              </Button>
            </form>
          </Form>

          {error && (
            <div className="mt-6 p-4 bg-destructive/10 border border-destructive/20 text-destructive rounded flex items-start gap-3">
              <ServerCrash className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold uppercase">Scan Failed</div>
                <div className="text-sm opacity-90">{(error as any)?.error || "An unexpected error occurred communicating with the analysis engine."}</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {result && (
        <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card className="md:col-span-2">
              <CardHeader className="pb-4">
                <CardTitle className="text-sm font-normal text-muted-foreground uppercase flex justify-between items-center">
                  <span>Target Information</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3"/> {new Date(result.scannedAt).toLocaleTimeString()}</span>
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
                result.verdict === 'safe' ? 'bg-success/10 text-success' : 
                result.verdict === 'suspicious' ? 'bg-warning/10 text-warning' : 
                'bg-destructive/10 text-destructive'
              }`}>
                <Shield className="w-12 h-12" />
              </div>
              <div>
                <div className="text-sm text-muted-foreground uppercase">Analysis Status</div>
                <div className="font-bold text-lg">COMPLETED</div>
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-normal text-muted-foreground uppercase">Detection Indicators</CardTitle>
            </CardHeader>
            <CardContent>
              {result.indicators.length > 0 ? (
                <div className="space-y-4">
                  {result.indicators.map((ind, i) => (
                    <div 
                      key={i} 
                      className="flex items-start gap-4 p-4 rounded bg-muted/50 border border-border animate-in fade-in slide-in-from-left-4"
                      style={{ animationDelay: `${i * 100}ms`, animationFillMode: 'backwards' }}
                    >
                      <div className="pt-0.5">
                        {ind.triggered ? (
                          <AlertCircle className={`w-5 h-5 ${ind.severity === 'high' ? 'text-destructive' : ind.severity === 'medium' ? 'text-warning' : 'text-primary'}`} />
                        ) : (
                          <div className="w-5 h-5 rounded-full border-2 border-muted" />
                        )}
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold ${ind.triggered ? '' : 'text-muted-foreground'}`}>{ind.name}</span>
                          {ind.triggered && (
                            <span className={`text-[10px] uppercase px-1.5 py-0.5 rounded-sm border ${
                              ind.severity === 'high' ? 'border-destructive/30 text-destructive' : 
                              ind.severity === 'medium' ? 'border-warning/30 text-warning' : 
                              'border-primary/30 text-primary'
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
        </div>
      )}
    </div>
  );
}
