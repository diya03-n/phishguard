import React, { useState } from "react";
import { useGetScanHistory, getGetScanHistoryQueryKey } from "@workspace/api-client-react";
import type { GetScanHistoryVerdict } from "@workspace/api-client-react";
import { Link } from "wouter";
import { ShieldCheck, AlertTriangle, ShieldAlert, ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VerdictBadge } from "@/components/verdict-badge";
import { formatDistanceToNow } from "date-fns";

export default function HistoryPage() {
  const [page, setPage] = useState(0);
  const limit = 10;
  const [verdictFilter, setVerdictFilter] = useState<GetScanHistoryVerdict | "all">("all");

  const queryParams = {
    limit,
    offset: page * limit,
    ...(verdictFilter !== "all" ? { verdict: verdictFilter } : {}),
  };

  const { data, isLoading } = useGetScanHistory(queryParams, {
    query: { queryKey: getGetScanHistoryQueryKey(queryParams) }
  });

  const handleFilterChange = (val: string) => {
    setVerdictFilter(val as GetScanHistoryVerdict | "all");
    setPage(0); // reset page on filter change
  };

  return (
    <div className="p-6 md:p-10 max-w-6xl mx-auto space-y-6 animate-in fade-in">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight uppercase">Scan Registry</h1>
          <p className="text-muted-foreground">Historical record of all analyzed targets.</p>
        </div>

        <div className="w-full sm:w-48">
          <Select value={verdictFilter} onValueChange={handleFilterChange}>
            <SelectTrigger className="font-mono uppercase">
              <SelectValue placeholder="Filter by verdict" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Verdicts</SelectItem>
              <SelectItem value="safe">Safe</SelectItem>
              <SelectItem value="suspicious">Suspicious</SelectItem>
              <SelectItem value="phishing">Phishing</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-20 bg-muted/50 rounded animate-pulse" />
          ))}
        </div>
      ) : data?.scans && data.scans.length > 0 ? (
        <div className="space-y-4">
          {data.scans.map((scan) => (
            <Card key={scan.id} className="hover:border-primary/50 transition-colors group">
              <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-lg truncate block max-w-[300px] sm:max-w-md">{scan.domain}</span>
                    <a href={scan.url} target="_blank" rel="noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground uppercase">
                    <span>ID: #{scan.id}</span>
                    <span>•</span>
                    <span>Risk: <span className="font-mono text-foreground">{scan.riskScore}</span></span>
                    <span>•</span>
                    <span>{formatDistanceToNow(new Date(scan.scannedAt), { addSuffix: true })}</span>
                  </div>
                </div>
                
                <div className="shrink-0">
                  <VerdictBadge verdict={scan.verdict} />
                </div>
              </CardContent>
            </Card>
          ))}

          <div className="flex items-center justify-between pt-6 border-t border-border mt-8">
            <div className="text-sm text-muted-foreground">
              Showing {data.scans.length} of {data.total} records
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="uppercase tracking-widest text-xs"
              >
                <ArrowLeft className="w-4 h-4 mr-2" /> Prev
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => setPage(p => p + 1)}
                disabled={(page + 1) * limit >= data.total}
                className="uppercase tracking-widest text-xs"
              >
                Next <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-border rounded bg-muted/20">
          <ShieldCheck className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
          <h3 className="text-lg font-medium mb-1">No Records Found</h3>
          <p className="text-muted-foreground">No scan history matches the current filters.</p>
        </div>
      )}
    </div>
  );
}
