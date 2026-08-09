"use client"

import * as React from "react"
import {
  DatabaseIcon,
  FileCheck2Icon,
  FileTextIcon,
  FolderSearch2Icon,
  LockKeyholeIcon,
  SearchIcon,
  ServerCogIcon,
  SparklesIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  demoLibraryDocuments,
  type LibraryDocument,
  type LibraryDocumentStatus,
} from "@/lib/library/demo-documents"
import { cn } from "@/lib/utils"

const statuses: Array<LibraryDocumentStatus | "All statuses"> = [
  "All statuses",
  "Ready",
  "Indexing",
  "Needs review",
]

const sources = ["All sources", "Upload", "Google Drive", "Notion"] as const

function StatusBadge({ status }: { status: LibraryDocumentStatus }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[10px] uppercase tracking-wide",
        status === "Ready" && "border-accent/30 bg-accent/8 text-accent",
        status === "Indexing" && "border-chart-3/30 bg-chart-3/8 text-chart-3",
        status === "Needs review" &&
          "border-chart-5/30 bg-chart-5/8 text-chart-5"
      )}
    >
      {status}
    </Badge>
  )
}

export function LibraryPreview() {
  const [query, setQuery] = React.useState("")
  const [status, setStatus] = React.useState<(typeof statuses)[number]>(
    "All statuses"
  )
  const [source, setSource] = React.useState<(typeof sources)[number]>(
    "All sources"
  )
  const [selected, setSelected] = React.useState<LibraryDocument | null>(null)

  const filteredDocuments = React.useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase()

    return demoLibraryDocuments.filter((document) => {
      const matchesQuery =
        normalizedQuery.length === 0 ||
        [document.name, document.owner, document.summary].some((value) =>
          value.toLocaleLowerCase().includes(normalizedQuery)
        )
      const matchesStatus =
        status === "All statuses" || document.status === status
      const matchesSource =
        source === "All sources" || document.source === source

      return matchesQuery && matchesStatus && matchesSource
    })
  }, [query, source, status])

  const readyCount = demoLibraryDocuments.filter(
    (document) => document.status === "Ready"
  ).length
  const sourceCount = new Set(
    demoLibraryDocuments.map((document) => document.source)
  ).size

  return (
    <div className="flex min-h-svh flex-1 flex-col bg-background">
      <header className="flex h-(--header-height) shrink-0 items-center border-b border-border/70 px-4 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator orientation="vertical" className="mx-3 h-4" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">Workspace Library</p>
        </div>
        <Badge
          variant="outline"
          className="ml-3 hidden border-primary/25 bg-primary/8 font-mono text-[10px] uppercase tracking-wider text-primary sm:inline-flex"
        >
          Preview
        </Badge>
      </header>

      <main className="flex-1 px-4 py-6 lg:px-6 lg:py-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 border-b border-border/70 pb-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-3 flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.2em] text-primary">
                <SparklesIcon className="size-3.5" />
                Workspace Library preview
              </div>
              <h1 className="text-3xl font-semibold tracking-[-0.035em]">
                Govern the knowledge behind every answer.
              </h1>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                This interface uses demonstration data to preview persistent
                enterprise sources. Real Library storage is not enabled yet.
              </p>
            </div>
            <div className="space-y-2 lg:text-right">
              <Button disabled>
                <DatabaseIcon />
                Add to library
              </Button>
              <p className="text-xs text-muted-foreground">
                Available after workspace persistence is enabled.
              </p>
            </div>
          </div>

          <section
            aria-label="Library summary"
            className="grid gap-3 py-6 md:grid-cols-3"
          >
            {[
              {
                label: "Documents",
                value: demoLibraryDocuments.length,
                detail: "Demonstration records",
                icon: FileTextIcon,
              },
              {
                label: "Ready",
                value: readyCount,
                detail: "Available for retrieval",
                icon: FileCheck2Icon,
              },
              {
                label: "Connected sources",
                value: sourceCount,
                detail: "Preview integrations",
                icon: ServerCogIcon,
              },
            ].map((metric) => {
              const Icon = metric.icon
              return (
                <Card key={metric.label} className="border-border/80 bg-card/70">
                  <CardHeader className="flex-row items-start justify-between pb-2">
                    <div>
                      <p className="text-xs text-muted-foreground">
                        {metric.label}
                      </p>
                      <CardTitle className="mt-1 text-2xl tabular-nums">
                        {metric.value}
                      </CardTitle>
                    </div>
                    <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-muted/50 text-muted-foreground">
                      <Icon className="size-4" />
                    </span>
                  </CardHeader>
                  <CardContent className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {metric.detail}
                  </CardContent>
                </Card>
              )
            })}
          </section>

          <section className="overflow-hidden rounded-xl border border-border bg-card/70">
            <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
              <div className="relative min-w-0 flex-1">
                <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search documents, owners, and topics"
                  aria-label="Search library"
                  className="pl-9"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 md:flex">
                <select
                  aria-label="Filter by status"
                  value={status}
                  onChange={(event) =>
                    setStatus(event.target.value as (typeof statuses)[number])
                  }
                  className="h-9 rounded-md border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {statuses.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter by source"
                  value={source}
                  onChange={(event) =>
                    setSource(event.target.value as (typeof sources)[number])
                  }
                  className="h-9 rounded-md border border-input bg-input/30 px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {sources.map((item) => (
                    <option key={item}>{item}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredDocuments.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-16 text-center">
                <FolderSearch2Icon className="mb-3 size-7 text-muted-foreground" />
                <p className="font-medium">No demonstration documents match.</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Clear a filter or try another search term.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Document</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Access</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-4 text-right">Last indexed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDocuments.map((document) => (
                    <TableRow key={document.id}>
                      <TableCell className="pl-4">
                        <button
                          type="button"
                          className="flex max-w-72 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                          onClick={() => setSelected(document)}
                        >
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60 text-primary">
                            <FileTextIcon className="size-4" />
                          </span>
                          <span className="truncate font-medium">
                            {document.name}
                          </span>
                        </button>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {document.source}
                      </TableCell>
                      <TableCell>{document.owner}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                          <LockKeyholeIcon className="size-3.5" />
                          {document.access}
                        </span>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={document.status} />
                      </TableCell>
                      <TableCell className="pr-4 text-right font-mono text-xs text-muted-foreground">
                        {document.lastIndexed}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </section>
        </div>
      </main>

      <Sheet
        open={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
      >
        <SheetContent>
          {selected && (
            <>
              <SheetHeader className="border-b border-border pr-12">
                <div className="mb-3 flex size-10 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary">
                  <FileTextIcon className="size-5" />
                </div>
                <SheetTitle>{selected.name}</SheetTitle>
                <SheetDescription>
                  Demonstration metadata only. No source file is stored.
                </SheetDescription>
              </SheetHeader>
              <div className="space-y-6 px-4">
                <div>
                  <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    Summary
                  </p>
                  <p className="text-sm leading-6">{selected.summary}</p>
                </div>
                <dl className="grid grid-cols-2 gap-4 border-y border-border py-4 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Owner</dt>
                    <dd className="mt-1">{selected.owner}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Pages</dt>
                    <dd className="mt-1 font-mono">{selected.pages}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Source</dt>
                    <dd className="mt-1">{selected.source}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Access</dt>
                    <dd className="mt-1">{selected.access}</dd>
                  </div>
                </dl>
                <StatusBadge status={selected.status} />
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}
