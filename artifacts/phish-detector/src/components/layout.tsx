import { Link, useLocation } from "wouter";
import { Activity, History, Shield, QrCode } from "lucide-react";
import { useHealthCheck } from "@workspace/api-client-react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { data: health } = useHealthCheck();

  const navItems = [
    { href: "/", label: "Scanner", icon: Shield },
    { href: "/qr", label: "QR Scanner", icon: QrCode },
    { href: "/history", label: "History", icon: History },
    { href: "/stats", label: "Stats", icon: Activity },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row font-mono text-sm">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-r border-border bg-card flex flex-col">
        <div className="p-4 border-b border-border flex items-center gap-2 text-primary">
          <Shield className="w-6 h-6" />
          <span className="font-bold text-lg tracking-wider">PHISHGUARD</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <div
                  className={`flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors ${
                    isActive
                      ? "bg-primary/10 text-primary border border-primary/20"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border text-xs flex items-center justify-between text-muted-foreground">
          <span>SYSTEM STATUS</span>
          <div className="flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${health?.status === 'ok' ? 'bg-success' : 'bg-warning'}`}></span>
            <span className="uppercase">{health?.status || 'UNKNOWN'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
