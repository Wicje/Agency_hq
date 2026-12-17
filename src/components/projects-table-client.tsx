"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { Button } from "@/components/fabricui/button";
import { ContextMenu, type ContextMenuItem } from "@/components/fabricui/context-menu";
import { DataTable, type DataTableColumn, type DataTableHandle } from "@/components/fabricui/data-table";
import { Drawer } from "@/components/fabricui/drawer";
import { InputGroup, InputGroupInput } from "@/components/fabricui/input";
import { Popover } from "@/components/fabricui/popover";
import { Select } from "@/components/fabricui/select";
import { Segmented } from "@/components/fabricui/tabs";
import { toast } from "@/components/fabricui/toast";
import { PROJECT_STATUSES, STATUS_META, type ProjectStatus } from "@/lib/domain";

export interface ProjectTableRow {
  id: string;
  slug: string;
  name: string;
  summary: string | null;
  type: "client" | "internal";
  status: ProjectStatus;
  clientName: string | null;
  clientCompany: string | null;
  clientEmail: string | null;
  targetLaunchLabel: string;
  updatedLabel: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function ProjectsTableClient({
  rows,
  initialType,
  initialStatus,
}: {
  rows: ProjectTableRow[];
  initialType: "all" | "client" | "internal";
  initialStatus: string;
}) {
  const router = useRouter();
  const tableRef = useRef<DataTableHandle>(null);
  const [typeFilter, setTypeFilter] = useState<"all" | "client" | "internal">(initialType);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<(string | number)[]>([]);
  const [inspectedProject, setInspectedProject] = useState<ProjectTableRow | null>(null);

  const filtered = useMemo(() => {
    return rows.filter((row) => {
      if (typeFilter !== "all" && row.type !== typeFilter) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      return true;
    });
  }, [rows, typeFilter, statusFilter]);

  const stageOptions = useMemo(
    () => [
      { value: "all", label: "All stages" },
      ...PROJECT_STATUSES.map((s) => ({
        value: s,
        label: STATUS_META[s].label,
      })),
    ],
    [],
  );

  const columns = useMemo<DataTableColumn<ProjectTableRow>[]>(
    () => [
      {
        key: "name",
        label: "Project",
        width: "34%",
        sort: (r) => r.name,
        skeleton: "person",
        html: (r) => {
          const initials = r.name
            .trim()
            .split(/\s+/)
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          return `<a href="/hq/projects/${esc(r.id)}" data-project-id="${esc(r.id)}" style="display:flex;align-items:center;gap:10px;text-decoration:none;color:inherit">
            <span class="avatar avatar--sm" data-name="${esc(r.name)}" data-weave>${esc(initials)}</span>
            <span style="min-width:0">
              <strong style="display:block;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.name)}</strong>
              <span style="display:block;font-size:12px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(r.summary || "No summary yet")}</span>
            </span>
          </a>`;
        },
      },
      {
        key: "client",
        label: "Client",
        width: "22%",
        sort: (r) => r.clientName || "Studio Internal",
        html: (r) =>
          r.clientName
            ? `<span>${esc(r.clientName)}${r.clientCompany ? `<span style="display:block;font-size:11.5px;opacity:.55">${esc(r.clientCompany)}</span>` : ""}</span>`
            : `<span style="opacity:.55">Studio internal</span>`,
      },
      {
        key: "type",
        label: "Type",
        width: "12%",
        sort: (r) => r.type,
        skeleton: "badge",
        html: (r) =>
          `<span class="fui fui-badge badge">${r.type === "internal" ? "Internal lab" : "Client"}</span>`,
      },
      {
        key: "status",
        label: "Stage",
        width: "14%",
        sort: (r) => r.status,
        skeleton: "badge",
        html: (r) => {
          const label = STATUS_META[r.status]?.label ?? r.status;
          const tone =
            r.status === "active" || r.status === "completed"
              ? "badge--success"
              : r.status === "onboarding"
                ? "badge--warning"
                : "";
          return `<span class="fui fui-badge badge ${tone}">${esc(label)}</span>`;
        },
      },
      {
        key: "target",
        label: "Target",
        width: "18%",
        align: "end",
        sort: (r) => r.targetLaunchLabel,
        html: (r) => `<span style="font-variant-numeric:tabular-nums;opacity:.75">${esc(r.targetLaunchLabel)}</span>`,
      },
    ],
    [],
  );

  const contextMenuItems = useMemo<ContextMenuItem[]>(
    () => [
      { id: "open", text: "Open project workspace", kbd: "↵" },
      { id: "inspect", text: "Quick inspect in drawer" },
      { id: "proposal", text: "Open proposal studio" },
      { sep: true },
      { id: "copy-portal", text: "Copy client portal URL" },
    ],
    [],
  );

  const findProjectFromRow = (target: HTMLElement): ProjectTableRow | undefined => {
    const tr = target.closest("tr");
    const link = tr?.querySelector<HTMLAnchorElement>("a[data-project-id]");
    const id = link?.dataset.projectId;
    return filtered.find((p) => p.id === id) ?? filtered[0];
  };

  return (
    <div className="relative space-y-4 font-sans">
      {/* Filter & Quick Popover Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          aria-label="Workspace type filter"
          value={typeFilter}
          onValueChange={(v) => setTypeFilter(v as "all" | "client" | "internal")}
          options={[
            { value: "all", label: "All projects" },
            { value: "client", label: "Client builds" },
            { value: "internal", label: "Internal labs" },
          ]}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            label="Stage"
            options={stageOptions}
            value={statusFilter}
            onValueChange={setStatusFilter}
          />

          <Popover
            label="Pipeline overview"
            bar={
              <span className="text-[12.5px] font-medium text-[var(--hq-text-secondary)]">
                {filtered.length} visible
              </span>
            }
            trigger="Summary"
          >
            <div className="space-y-2 p-3 text-[12.5px]">
              <p className="font-medium text-[var(--hq-text)]">Workspace breakdown</p>
              <div className="flex justify-between text-[var(--hq-text-secondary)]">
                <span>Client builds</span>
                <span className="tabular-nums">
                  {rows.filter((r) => r.type === "client").length}
                </span>
              </div>
              <div className="flex justify-between text-[var(--hq-text-secondary)]">
                <span>Internal labs</span>
                <span className="tabular-nums">
                  {rows.filter((r) => r.type === "internal").length}
                </span>
              </div>
              <div className="flex justify-between text-[var(--hq-text-secondary)]">
                <span>Active builds</span>
                <span className="tabular-nums">
                  {rows.filter((r) => r.status === "active").length}
                </span>
              </div>
            </div>
          </Popover>
        </div>
      </div>

      {/* Right-click ContextMenu wrapping Fabric Kit DataTable */}
      <ContextMenu
        label="Project actions"
        selector="tbody tr"
        items={contextMenuItems}
        onSelect={(item, target) => {
          const project = findProjectFromRow(target);
          if (!project) return;
          if (item.id === "open") router.push(`/hq/projects/${project.id}`);
          else if (item.id === "inspect") setInspectedProject(project);
          else if (item.id === "proposal") router.push(`/hq/projects/${project.id}?tab=proposal`);
          else if (item.id === "copy-portal") {
            const url = `${window.location.origin}/portal/${project.slug}`;
            navigator.clipboard?.writeText(url);
            toast.success("Copied client portal link", { description: url });
          }
        }}
      >
        <div className="rounded-xl border border-[var(--hq-border)] bg-[var(--hq-surface)] p-1">
          <DataTable
            ref={tableRef}
            rows={filtered}
            columns={columns}
            rowId={(r) => r.id}
            pageSize={8}
            selectable
            onSelect={setSelectedIds}
            search={(row, q) => {
              const s = q.toLowerCase();
              return (
                row.name.toLowerCase().includes(s) ||
                (row.clientName ?? "").toLowerCase().includes(s) ||
                (row.clientCompany ?? "").toLowerCase().includes(s) ||
                row.status.toLowerCase().includes(s)
              );
            }}
            toolbar={
              <div className="flex flex-wrap items-center justify-between gap-3 px-2 py-1.5">
                <InputGroup className="w-full max-w-xs">
                  <Search className="icon" />
                  <InputGroupInput
                    placeholder="Filter projects or clients…"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      tableRef.current?.search(e.target.value);
                    }}
                  />
                </InputGroup>
                <span className="text-[12px] text-[var(--hq-text-muted)]">
                  Right-click any row for quick actions
                </span>
              </div>
            }
          >
            {selectedIds.length > 0 ? (
              <div className="flex items-center justify-between border-t border-[var(--hq-border-subtle)] px-3 py-2 text-[12.5px]">
                <span className="text-[var(--hq-text-secondary)]">
                  {selectedIds.length} {selectedIds.length === 1 ? "project" : "projects"} selected
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    onClick={() => {
                      const first = filtered.find((p) => p.id === String(selectedIds[0]));
                      if (first) setInspectedProject(first);
                    }}
                  >
                    Quick inspect
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => tableRef.current?.select([])}
                  >
                    Clear
                  </Button>
                </div>
              </div>
            ) : null}
          </DataTable>
        </div>
      </ContextMenu>

      {/* Fabric Kit Bottom Drawer for Quick Project Inspection */}
      <Drawer
        label="Project quick inspector"
        open={Boolean(inspectedProject)}
        onOpenChange={(isOpen) => {
          if (!isOpen) setInspectedProject(null);
        }}
        width={540}
      >
        {inspectedProject ? (
          <div className="space-y-4 p-5 font-sans">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[16px] font-semibold text-[var(--hq-text)]">
                  {inspectedProject.name}
                </h3>
                <p className="mt-0.5 text-[12.5px] text-[var(--hq-text-muted)]">
                  {inspectedProject.clientName
                    ? `${inspectedProject.clientName}${inspectedProject.clientCompany ? ` · ${inspectedProject.clientCompany}` : ""}`
                    : "Studio internal lab"}
                </p>
              </div>
              <span className="rounded-md border border-[var(--hq-border)] bg-[var(--hq-well)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--hq-text-secondary)]">
                {STATUS_META[inspectedProject.status]?.label ?? inspectedProject.status}
              </span>
            </div>

            <p className="text-[13px] leading-relaxed text-[var(--hq-text-secondary)]">
              {inspectedProject.summary || "No project summary added yet."}
            </p>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--hq-border-subtle)] pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const url = `${window.location.origin}/portal/${inspectedProject.slug}`;
                  navigator.clipboard?.writeText(url);
                  toast.success("Copied client portal link");
                }}
              >
                Copy portal URL
              </Button>
              <Link href={`/hq/projects/${inspectedProject.id}`}>
                <Button type="button" variant="primary" size="sm">
                  Open workspace
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        ) : null}
      </Drawer>
    </div>
  );
}
