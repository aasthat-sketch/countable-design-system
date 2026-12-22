import React, { useState, useEffect } from "react";
import { canSendInvites } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import { SHOW_REGION_LABELS, SHOW_MULTI_OFFICE, activeFirmIdOrMain } from "@/lib/featureFlags";

function Highlight({ text, query }: { text: string; query: string }) {
 if (!query.trim()) return <>{text}</>;
 const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
 const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
 return (
 <>
 {parts.map((part, i) =>
 part.toLowerCase() === query.toLowerCase() ? (
 <mark key={i} className="bg-yellow-200 dark:bg-yellow-800 text-yellow-900 dark:text-yellow-100 rounded-sm px-0.5 not-italic">{part}</mark>
 ) : (
 <span key={i}>{part}</span>
 )
 )}
 </>
 );
}
import { useNavigate, Link } from "react-router-dom";
import { toast } from "sonner";
import { Search, ChevronDown, Pencil, Trash2, Download, Mail, ClipboardPlus, UserPlus, RefreshCw, Users, UserX, UserCheck, Clock, UsersRound } from "lucide-react";
import { ExpandableIconButton } from "@/components/ui/expandable-icon-button";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Layout } from "@/components/Layout";
import { StyledCard } from "@/components/ui/card";
import { ClientRightPanel } from "@/components/ClientRightPanel";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { clientsData, loadClients, Client } from "@/data/clientsData";
import { engagementsData } from "@/data/engagementsData";
import { getClientSourceIntegration, CLIENT_CONNECTION_EVENT } from "@/lib/clientSource";
import { isXeroConnectionOutdated, XERO_PERMISSIONS_EVENT } from "@/lib/xeroPermissions";
import { SourceConnectionModal } from "@/components/SourceConnectionModal";
import { accountingProviders } from "@/lib/accountingProviders";

function getActiveFirm() {
  try {
    const profiles = JSON.parse(localStorage.getItem("firmProfiles") || "[]");
    const id = activeFirmIdOrMain(localStorage.getItem("activeFirmId"));
    return profiles.find((f: { id: string; region: string; name: string }) => f.id === id) as { id: string; region: "ca" | "us"; name: string } ?? { id: "firm-ca-1", region: "ca" as const, name: "Maple Grove Accounting PC" };
  } catch {
    return { id: "firm-ca-1", region: "ca" as const, name: "Maple Grove Accounting PC" };
  }
}

// Sample partners data for the dropdown
const partners = [
 { id: "cpt-10176", name: "Cpt Group", email: "cpt10176canada@yopmail.com", role: "cpt-10176", color: "bg-emerald-500" },
 { id: "tp-1", name: "Test Plaid pla", email: "testplaid@yopmail.com", role: "mrt", color: "bg-gray-400" },
 { id: "st-1", name: "Staff Test", email: "stafftest@yopmail.com", role: "HV", color: "bg-emerald-500" },
 { id: "nj-1", name: "nimma joel", email: "nimmab@yopmail.com", role: "kio", color: "bg-indigo-500" },
 { id: "mh-1", name: "Monte Heilig", email: "ptgamarv36mosagnte@gmail.com", role: "Senior Manager", color: "bg-amber-600" },
 { id: "ja-1", name: "Jangaiah Arige", email: "ptgamarv36jangaiadah@gmail.com", role: "Manager", color: "bg-lime-500" },
 { id: "jl-1", name: "Jude Law", email: "ptgamarv36judedad@gmail.com", role: "Staff", color: "bg-purple-500" },
 { id: "jd-1", name: "Joey doem", email: "joey.team@yopmail.com", role: "", color: "bg-teal-500" },
];

const acceptedCount = clientsData.filter(c => c.status === 'Accepted').length;
const pendingCount = clientsData.filter(c => c.status === 'Invite Now' || c.status === 'Pending').length;

const stats = [
 { label: "Active Clients", value: String(acceptedCount) },
 { label: "Pending Clients", value: String(pendingCount) },
 { label: "Total Clients", value: String(clientsData.length) },
];

// Portal Status pill for each stored client status
const PORTAL_STATUS: Record<Client["status"], { label: string; className: string }> = {
 Accepted: { label: "Accepted", className: "border-emerald-600 text-emerald-600" },
 Pending: { label: "Invited", className: "border-orange-600 text-orange-600" },
 "Invite Now": { label: "Invite Now", className: "border-primary text-primary" },
 Archived: { label: "Archived", className: "border-border text-muted-foreground" },
};

const PortalStatusBadge = ({ status }: { status: Client["status"] }) => {
 const { label, className } = PORTAL_STATUS[status];
 return <Badge variant="outline" className={cn("px-2.5 py-0.5", className)}>{label}</Badge>;
};

const IntegrationCell = ({ type, outdated, onConnect }: { type: string; outdated: boolean; onConnect: () => void }) => {
 // The row is clickable (selects the client), so the connect / manage buttons must not bubble up to it.
 const open = (e: React.MouseEvent) => { e.stopPropagation(); onConnect(); };
 const pillClasses = "flex items-center justify-center gap-1.5 h-7 w-full px-2 border rounded-full cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
 if (type === "xero") {
 return (
 <button
 type="button"
 aria-label={outdated ? "Manage Xero connection, permissions need updating" : "Manage Xero connection"}
 onClick={open}
 className={cn(pillClasses, "bg-card hover:bg-muted", outdated ? "border-destructive" : "border-border")}
 >
 <img src={accountingProviders.xero.logo} alt="" className="h-4 w-4" />
 <span className="text-xs font-medium text-foreground">Xero</span>
 </button>
 );
 }
 if (type === "quickbooks") {
 return (
 <button type="button" aria-label="Manage QuickBooks connection" onClick={open} className={cn(pillClasses, "bg-muted dark:bg-[hsl(var(--m3-inverse-surface))] border-border hover:border-foreground/40")}>
 <img src={accountingProviders.quickbooks.badgeLogo} alt="" className="h-4" />
 </button>
 );
 }
 if (type === "sage") {
 return (
 <button type="button" aria-label="Manage Sage connection" onClick={open} className={cn(pillClasses, "bg-card border-border hover:bg-muted")}>
 <img src={accountingProviders.sage.logo} alt="" className="h-5" />
 </button>
 );
 }
 return <Button variant="secondary" size="sm" className="h-7 w-full text-xs font-semibold" onClick={open}>Connect</Button>;
};

const EMPTY = "-";

// Bulk buttons are grey until a row is checked
const DISABLED_ACTION = "disabled:border-border disabled:bg-muted disabled:text-muted-foreground";

// Engagements in engagementsData that belong to this client (it stores either the entity or the legal name)
const engagementCount = (client: Client) => {
 const names = [client.entityName, client.legalEntityName].map(n => n.trim().toLowerCase());
 return Object.values(engagementsData).filter(e => names.includes(e.client.trim().toLowerCase())).length;
};

const partnerOf = (client: Client) => client.assignedPartner || client.engagementPartner;

// Name plus a people icon, right-aligned; "-" plus the icon when nobody is assigned
const PeopleCell = ({ name }: { name?: string | null }) => (
 <div className="flex items-center justify-end gap-2">
 <span className="truncate">{name || EMPTY}</span>
 <Users className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
 </div>
);

const RowAction = ({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) => (
 <Tooltip>
 <TooltipTrigger asChild>
 <Button variant="ghost" size="icon-sm" aria-label={label} disabled={disabled} className="[&_svg]:size-4" onClick={e => { e.stopPropagation(); onClick(); }}>
 {children}
 </Button>
 </TooltipTrigger>
 <TooltipContent>{label}</TooltipContent>
 </Tooltip>
);

// Table columns in the platform's order. Checkbox (first) and Actions (last) are fixed and rendered separately.
type ClientColumn = {
 id: string;
 label: string;
 className?: string;
 cell: (client: Client) => React.ReactNode;
};

export default function Clients() {
 const navigate = useNavigate();
 const [searchQuery, setSearchQuery] = useState("");
 const [partnerSearch, setPartnerSearch] = useState("");
 const [activeTab, setActiveTab] = useState("my-clients");
 const [selectedClient, setSelectedClient] = useState<string | null>(null);
 const [clientList, setClientList] = useState<Client[]>(() => loadClients());
 const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
 const [assignOpen, setAssignOpen] = useState(false);
 const [activeFirm, setActiveFirm] = useState(getActiveFirm);
 useEffect(() => {
  const handler = () => setActiveFirm(getActiveFirm());
  window.addEventListener("firmSwitched", handler);
  return () => window.removeEventListener("firmSwitched", handler);
 }, []);
 // A client connection can change from the modal below (or elsewhere), so re-render the badges when it does.
 const [, setConnVersion] = useState(0);
 const [connectingClient, setConnectingClient] = useState<Client | null>(null);
 const connectingType = connectingClient ? (getClientSourceIntegration(connectingClient.entityName) ?? "none") : "none";
 const connectingProvider = connectingType === "quickbooks" || connectingType === "xero" || connectingType === "sage" ? connectingType : null;
 useEffect(() => {
  const bump = () => setConnVersion(v => v + 1);
  window.addEventListener(CLIENT_CONNECTION_EVENT, bump);
  window.addEventListener(XERO_PERMISSIONS_EVENT, bump);
  return () => {
   window.removeEventListener(CLIENT_CONNECTION_EVENT, bump);
   window.removeEventListener(XERO_PERMISSIONS_EVENT, bump);
  };
 }, []);

 const filteredClients = clientList
  // Offices are region-based, so with multi-office on the list follows the active office
  .filter(c => !SHOW_MULTI_OFFICE || c.clientCountry === activeFirm.region)
  .filter(c =>
   c.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
   c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
   c.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

 // Bulk actions only touch checked rows that are still visible under the current search
 const checkedClients = filteredClients.filter(c => checkedIds.has(c.id));
 const hasChecked = checkedClients.length > 0;
 const allChecked = hasChecked && checkedClients.length === filteredClients.length;
 const clientsLabel = (n: number) => `${n} client${n === 1 ? "" : "s"}`;

 const toggleChecked = (clientId: string) => setCheckedIds(prev => {
  const next = new Set(prev);
  if (!next.delete(clientId)) next.add(clientId);
  return next;
 });
 const toggleAll = () => setCheckedIds(allChecked ? new Set() : new Set(filteredClients.map(c => c.id)));

 const assignPartner = (name: string | null) => {
  const ids = new Set(checkedClients.map(c => c.id));
  setClientList(prev => prev.map(c => ids.has(c.id) ? { ...c, assignedPartner: name ?? "", engagementPartner: name ?? "" } : c));
  setAssignOpen(false);
  toast.success(name ? `${name} assigned to ${clientsLabel(ids.size)}` : `Partner removed from ${clientsLabel(ids.size)}`);
 };

 const inviteClients = (list: Client[]) => {
  const toInvite = list.filter(c => c.status === "Invite Now" || c.status === "Pending");
  if (toInvite.length === 0) {
   toast.info("The selected clients have already accepted their invites");
   return;
  }
  const ids = new Set(toInvite.map(c => c.id));
  setClientList(prev => prev.map(c => ids.has(c.id) ? { ...c, status: "Pending" as const } : c));
  toast.success(toInvite.length === 1 ? `Invite sent to ${toInvite[0].entityName}` : `Invites sent to ${clientsLabel(toInvite.length)}`);
 };

 const handleDeleteClient = (client: Client) => {
  setClientList(prev => prev.filter(c => c.id !== client.id));
  toast.success(`Client ${client.id} deleted`);
 };

 const tabs = [
 { id: "my-clients", label: "My Clients" },
 { id: "all-clients", label: "All Clients" },
 { id: "unassigned", label: "Unassigned" },
 { id: "archived", label: "Archived" },
 ];

 const selectedClientData = clientsData.find(c => c.id === selectedClient);

 const columns: ClientColumn[] = [
  { id: "clientId", label: "Client ID", cell: client => client.id ? <Highlight text={client.id} query={searchQuery} /> : EMPTY },
  { id: "entityName", label: "Entity Name", cell: client => (
   <Link to={`/clients/${client.id}`} title={client.entityName} className="block max-w-[180px] truncate text-link hover:underline" onClick={e => e.stopPropagation()}>
    <Highlight text={client.entityName} query={searchQuery} />
   </Link>
  ) },
  { id: "entityType", label: "Entity Type", cell: client => client.entityType || EMPTY },
  { id: "integrations", label: "Integrations", className: "min-w-[148px]", cell: client => (
   <IntegrationCell
    type={getClientSourceIntegration(client.entityName) ?? "none"}
    outdated={isXeroConnectionOutdated(client.entityName)}
    onConnect={() => setConnectingClient(client)}
   />
  ) },
  { id: "contactName", label: "Contact Name", cell: client => client.contactName || EMPTY },
  { id: "email", label: "Email", cell: client => client.email ? (
   <a href={`mailto:${client.email}`} title={client.email} className="block max-w-[200px] truncate text-link hover:underline" onClick={e => e.stopPropagation()}>
    <Highlight text={client.email} query={searchQuery} />
   </a>
  ) : EMPTY },
  { id: "repository", label: "Repository", cell: () => <span className="text-link cursor-pointer hover:underline">Repository</span> },
  { id: "assignedPartner", label: "Assigned Partner", className: "text-right", cell: client => <PeopleCell name={partnerOf(client)} /> },
  { id: "engagements", label: "Engagements", className: "text-center", cell: client => {
   const count = engagementCount(client);
   return count > 0 ? <span className="text-link">{count}</span> : EMPTY;
  } },
  { id: "portalStatus", label: "Portal Status", cell: client => <PortalStatusBadge status={client.status} /> },
  { id: "assignedTeam", label: "Assigned Team", className: "text-right", cell: client => <PeopleCell name={client.assignedTeam} /> },
  { id: "cellPhone", label: "Cell Phone", cell: client => client.cellPhone || EMPTY },
 ];

 const headClasses = "sticky top-0 z-10 bg-muted border-b border-border px-4 py-3 text-left text-xs font-semibold text-foreground whitespace-nowrap";
 const cellClasses = "border-b border-border px-4 py-2 text-sm text-foreground whitespace-nowrap";

 const renderClientRow = (client: Client) => {
  const highlighted = selectedClient === client.id || checkedIds.has(client.id);
  return (
   <tr
    key={client.id}
    className={cn("group cursor-pointer transition-colors hover:bg-muted", highlighted && "bg-muted")}
    onClick={() => setSelectedClient(client.id)}
   >
    <td className={cellClasses} onClick={e => e.stopPropagation()}>
     <Checkbox checked={checkedIds.has(client.id)} onCheckedChange={() => toggleChecked(client.id)} aria-label={`Select ${client.entityName}`} />
    </td>
    {columns.map(col => <td key={col.id} className={cn(cellClasses, col.className)}>{col.cell(client)}</td>)}
    {/* Opaque background, so scrolled columns don't show through the sticky cell */}
    <td className={cn(cellClasses, "sticky right-0 border-l transition-colors group-hover:bg-muted", highlighted ? "bg-muted" : "bg-card")}>
     <div className="flex items-center justify-center gap-1">
      {client.status === "Accepted" ? (
       <RowAction label="Create engagement" onClick={() => navigate("/engagements/create", { state: { clientName: client.entityName } })}>
        <ClipboardPlus className="text-muted-foreground/60" />
       </RowAction>
      ) : (
       <RowAction label={client.status === "Pending" ? "Resend invite" : "Send invite"} disabled={!canSendInvites() || client.status === "Archived"} onClick={() => inviteClients([client])}>
        <Mail className="text-muted-foreground/60" />
       </RowAction>
      )}
      <RowAction label="Edit client" onClick={() => toast.info(`Edit client ${client.id}`)}>
       <Pencil className="text-primary" />
      </RowAction>
      <RowAction label="Delete client" onClick={() => handleDeleteClient(client)}>
       <Trash2 className="text-destructive" />
      </RowAction>
     </div>
    </td>
   </tr>
  );
 };

 return (
 <Layout title="Clients">
 <div className="flex h-full overflow-hidden bg-background">
 {/* Main Content */}
 <div className="flex-1 p-6 overflow-hidden flex flex-col min-w-0">
 <div className="flex flex-col flex-1 gap-5 min-h-0">
 {/* Stats Cards */}
 <div className="flex items-center gap-3 flex-shrink-0">
 {stats.map((stat, index) => {
 const config = [
 { color: 'text-primary', bg: 'bg-primary/10', icon: UserCheck, animation: '' },
 { color: 'text-primary', bg: 'bg-primary/10', icon: Clock, animation: '' },
 { color: 'text-primary', bg: 'bg-primary/10', icon: UsersRound, animation: '' },
 ];
 const { color, bg, icon: Icon, animation } = config[index];
 return (
 <div
 key={index}
 className="flex items-center gap-3 px-5 py-3 flex-1 bg-card border border-border shadow-sm cursor-default hover:shadow-md transition-shadow"
 style={{ borderRadius: '12px' }}
 >
 <div className={`w-9 h-9 rounded-full ${bg} flex items-center justify-center shrink-0`}>
 <Icon className={`h-4.5 w-4.5 ${color} ${animation}`} strokeWidth={2} />
 </div>
 <div className="flex flex-col">
 <span className={`text-xl font-bold leading-none ${color}`}>{stat.value}</span>
 <span className="text-[13px] font-medium text-foreground leading-tight mt-0.5 whitespace-nowrap">{stat.label}</span>
 </div>
 </div>
 );
 })}
 </div>

 {SHOW_MULTI_OFFICE && (
 <p className="text-sm text-muted-foreground">
  {SHOW_REGION_LABELS && <>{activeFirm.region === "ca" ? "🇨🇦" : "🇺🇸"} </>}{activeFirm.name}{SHOW_REGION_LABELS && <> · {activeFirm.region === "ca" ? "CA-cell" : "US-cell"}</>}
 </p>
 )}

 {/* Tabs and Actions Row */}
 <div className="flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
 {/* Tabs */}
 <div className="flex items-center gap-1 bg-card rounded-lg border border-border p-1">
 {tabs.map((tab) => (
 <button
 key={tab.id}
 onClick={() => setActiveTab(tab.id)}
 className={`px-4 py-1.5 text-sm font-medium whitespace-nowrap transition-colors rounded-sm ${
 activeTab === tab.id
 ? "bg-[#1C63A6] text-white"
 : "text-muted-foreground hover:bg-muted"
 }`}
 >
 {tab.label}
 </button>
 ))}
 </div>

 {/* Actions and Add Client Button */}
 <div className="flex items-center gap-2">
 <ExpandableIconButton variant="secondary" icon={<RefreshCw className="h-4 w-4" />} label="Refresh" />
 <Popover open={assignOpen} onOpenChange={setAssignOpen}>
 <PopoverTrigger asChild>
 <ExpandableIconButton
 variant="outline"
 className={DISABLED_ACTION}
 disabled={!hasChecked}
 icon={<UserPlus className="h-4 w-4" />}
 label={<span className="flex items-center gap-2">Assign Partner<ChevronDown className="!size-4" /></span>}
 />
 </PopoverTrigger>
 <PopoverContent className="w-72 p-0 bg-card" align="start">
 <div className="p-3 border-b border-border">
 <div className="relative">
 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
 <Input placeholder="Search" value={partnerSearch} onChange={(e) => setPartnerSearch(e.target.value)} className="pl-9 h-9 text-sm" />
 </div>
 </div>
 <div className="p-2 border-b border-border">
 <button onClick={() => assignPartner(null)} className="flex items-center gap-2 w-full px-2 py-1.5 text-sm text-muted-foreground hover:bg-muted rounded transition-colors">
 <UserX className="h-4 w-4" />
 Unassign
 </button>
 </div>
 <ScrollArea className="h-72">
 <div className="p-2">
 {partners.filter(p => p.name.toLowerCase().includes(partnerSearch.toLowerCase()) || p.email.toLowerCase().includes(partnerSearch.toLowerCase())).map((partner) => (
 <button key={partner.id} onClick={() => assignPartner(partner.name)} className="flex items-start gap-3 w-full px-2 py-2.5 text-left hover:bg-primary hover:text-primary-foreground rounded transition-colors group">
 <div className={`h-8 w-8 rounded-full ${partner.color} flex items-center justify-center text-white text-xs font-medium flex-shrink-0`}>
 {partner.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
 </div>
 <div className="flex-1 min-w-0">
 <p className="text-sm font-medium truncate">{partner.name}</p>
 <p className="text-xs text-primary group-hover:text-primary-foreground truncate">{partner.email}</p>
 {partner.role && <p className="text-xs text-muted-foreground group-hover:text-primary-foreground/70 truncate">{partner.role}</p>}
 </div>
 </button>
 ))}
 </div>
 </ScrollArea>
 </PopoverContent>
 </Popover>
 {canSendInvites() && <ExpandableIconButton variant="outline" className={DISABLED_ACTION} disabled={!hasChecked} icon={<Mail className="h-4 w-4" />} label="Invite All" onClick={() => inviteClients(checkedClients)} />}
 <ExpandableIconButton variant="secondary" icon={<Download className="h-4 w-4" />} label="Export" />
 <div className="relative">
 <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
 <Input placeholder="Search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 w-40 h-9 text-sm" />
 </div>
 <DropdownMenu>
 <DropdownMenuTrigger asChild>
 <Button>
 Add Client
 <ChevronDown className="!size-4" />
 </Button>
 </DropdownMenuTrigger>
 <DropdownMenuContent align="end" className="min-w-max">
 <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/clients/add-new-v3")}>Add New Client</DropdownMenuItem>
 <DropdownMenuItem className="cursor-pointer" onClick={() => toast.info("Uploading existing clients is coming soon")}>Upload Existing Clients</DropdownMenuItem>
 </DropdownMenuContent>
 </DropdownMenu>
 </div>
 </div>

 {/* Clients Table */}
 <StyledCard className="overflow-hidden flex flex-col flex-1 min-h-0 -mt-2">
 <div className="flex-1 overflow-x-auto overflow-y-scroll">
 {/* Separate borders: collapsed ones don't travel with sticky cells */}
 <table className="w-full border-separate border-spacing-0">
 <thead>
 <tr>
 <th className={cn(headClasses, "w-10")}>
 <Checkbox checked={allChecked} indeterminate={hasChecked && !allChecked} onCheckedChange={toggleAll} aria-label="Select all clients" />
 </th>
 {columns.map(col => <th key={col.id} className={cn(headClasses, col.className)}>{col.label}</th>)}
 <th className={cn(headClasses, "right-0 z-20 border-l text-center")}>Actions</th>
 </tr>
 </thead>
 <tbody>
 {filteredClients.length === 0 && (
 <tr>
 <td colSpan={columns.length + 2} className="px-6 py-16 text-center">
 <Search className="h-8 w-8 text-muted-foreground/40 mx-auto mb-3" />
 <p className="text-sm font-medium text-foreground">No clients match the current filters</p>
 <p className="text-xs text-muted-foreground mt-1">Try adjusting your search or filter criteria</p>
 </td>
 </tr>
 )}
 {filteredClients.map(renderClientRow)}
 </tbody>
 </table>
 </div>
 </StyledCard>
 </div>
 </div>

 {/* Right Panel */}
 <ClientRightPanel className="flex-shrink-0 h-full" clientName={selectedClientData?.entityName || 'Select a client'} />
 </div>
 <SourceConnectionModal open={connectingClient !== null} onOpenChange={open => { if (!open) setConnectingClient(null); }} clientName={connectingClient?.entityName ?? ""} connectionName={connectingClient?.legalEntityName} onComplete={() => setConnVersion(v => v + 1)} initialStep={connectingProvider ? "connected" : "select"} initialProvider={connectingProvider} />
 </Layout>
 );
}
